"use client";

import { useClockSeconds } from "@/lib/hooks/use-clock-time";
import { cn, formatClockTime, todayAt } from "@/lib/utils";

function formatRemaining(seconds: number): string {
  if (seconds < 60) return `${seconds} sec left`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes} min left`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} hr${rest ? ` ${rest} min` : ""} left`;
}

// A stroke as wide as its radius fills to the centre, giving a pie wedge whose
// size is just a dash length.
const PIE_RADIUS = 6.5;
const PIE_LENGTH = 2 * Math.PI * PIE_RADIUS;

/**
 * A clock face that starts full at `startTime` and empties clockwise until
 * `completeBy`, with a hand that ticks each second. Only render it between the
 * two; the caller decides when that is.
 */
export function TaskCountdown({
  startTime,
  completeBy,
}: {
  startTime: string;
  completeBy: string;
}) {
  const now = useClockSeconds();
  const start = todayAt(startTime);
  const end = todayAt(completeBy);
  const remaining = Math.min(end - start, Math.max(0, end - now));
  const fraction = remaining / (end - start);
  const elapsed = end - start - remaining;

  const color =
    fraction > 0.5 ? "text-emerald-500" : fraction > 0.2 ? "text-amber-500" : "text-red-500";

  return (
    <div className="mt-1 flex items-center gap-2">
      <svg
        viewBox="0 0 32 32"
        aria-hidden
        className={cn(
          "h-9 w-9 shrink-0 transition-colors duration-1000",
          color,
          remaining <= 60 && "animate-pulse motion-reduce:animate-none"
        )}
      >
        <circle cx="16" cy="16" r="14.5" fill="white" stroke="currentColor" strokeWidth="2" />
        <circle
          cx="16"
          cy="16"
          r={PIE_RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth={PIE_RADIUS * 2}
          strokeDasharray={`${fraction * PIE_LENGTH} ${PIE_LENGTH}`}
          // From 12 o'clock, the used-up part is behind the wedge's leading edge.
          style={{
            transform: `rotate(${(1 - fraction) * 360 - 90}deg)`,
            transformOrigin: "16px 16px",
          }}
          className="opacity-80 transition-all duration-1000 ease-linear motion-reduce:transition-none"
        />
        {/* Second hand. Counts up without wrapping so it never spins back. */}
        <line
          x1="16"
          y1="16"
          x2="16"
          y2="5"
          strokeWidth="1.75"
          strokeLinecap="round"
          style={{ transform: `rotate(${elapsed * 6}deg)`, transformOrigin: "16px 16px" }}
          className="stroke-gray-800 transition-transform duration-200 ease-out motion-reduce:transition-none"
        />
        <circle cx="16" cy="16" r="1.75" className="fill-gray-800" />
      </svg>
      <div className="min-w-0 text-xs leading-tight">
        <p className="font-bold tabular-nums">{formatRemaining(remaining)}</p>
        <p className="font-medium text-foreground/60">by {formatClockTime(completeBy)}</p>
      </div>
    </div>
  );
}
