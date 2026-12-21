"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { Volume2 } from "lucide-react";
import { useClockSeconds } from "@/lib/hooks/use-clock-time";
import { useCompletions } from "@/lib/hooks/use-completions";
import { useTasks } from "@/lib/hooks/use-tasks";
import {
  isAudioReady,
  playFailSound,
  playWarningSound,
  subscribeAudio,
  unlockAudio,
} from "@/lib/sounds";
import { getDayOfWeek, getTodayDateString, todayAt } from "@/lib/utils";

const WARNING_LEAD = 60;
// How late an alarm may still sound. Covers a background tab, whose timers can
// drop to once a minute, without replaying old alarms when a tablet wakes up.
const GRACE = 60;

/**
 * Sounds for today's unfinished tasks: a warning a minute before each start
 * time and a fail sound when each due time passes. Always about the real today,
 * whichever day is being viewed.
 */
export function TaskAlarms() {
  const now = useClockSeconds();
  const { tasks } = useTasks();
  const { completions, loading } = useCompletions({ date: getTodayDateString() });
  const audioReady = useSyncExternalStore(subscribeAudio, isAudioReady, () => true);
  const lastCheck = useRef<number | null>(null);

  const doneIds = new Set(completions.map((c) => c.taskId));
  const today = getDayOfWeek(new Date());
  const pending = loading
    ? []
    : tasks.filter(
        (t) =>
          t.active !== false &&
          (t.repeatDays.length === 0 || t.repeatDays.includes(today)) &&
          !doneIds.has(t.id)
      );
  const warnings = pending.flatMap((t) =>
    t.startTime && t.completeBy ? [todayAt(t.startTime) - WARNING_LEAD] : []
  );
  const deadlines = pending.flatMap((t) => (t.completeBy ? [todayAt(t.completeBy)] : []));

  useEffect(() => {
    const previous = lastCheck.current;
    lastCheck.current = now;
    // Nothing sounds for times that passed before the page was opened.
    if (previous === null) return;

    const isDue = (time: number) => time > previous && time <= now && now - time < GRACE;
    // One sound each, however many tasks share the moment.
    const failed = deadlines.some(isDue);
    if (failed) playFailSound();
    if (warnings.some(isDue)) playWarningSound(failed ? 2.5 : 0);
  });

  // Browsers keep audio off until the page is touched, and iOS can turn it off
  // again after sleep, so any tap or key anywhere switches it (back) on.
  useEffect(() => {
    const events = ["click", "touchend", "keydown"] as const;
    const handleVisible = () => {
      if (document.visibilityState === "visible") unlockAudio();
    };
    unlockAudio();
    events.forEach((e) => window.addEventListener(e, unlockAudio, true));
    document.addEventListener("visibilitychange", handleVisible);
    return () => {
      events.forEach((e) => window.removeEventListener(e, unlockAudio, true));
      document.removeEventListener("visibilitychange", handleVisible);
    };
  }, []);

  const hasUpcoming = [...warnings, ...deadlines].some((time) => time > now);
  if (audioReady || !hasUpcoming) return null;

  return (
    <button
      type="button"
      onClick={unlockAudio}
      className="fixed bottom-24 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-gray-900 px-5 py-3 text-sm font-bold text-white shadow-lg md:bottom-6"
    >
      <Volume2 className="h-5 w-5" aria-hidden />
      Tap to turn on task sounds
    </button>
  );
}
