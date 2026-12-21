import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { TIME_SLOTS } from "./constants";
import type { DayOfWeek, TimeSlot } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getCurrentTimeSlot(): TimeSlot {
  const hour = new Date().getHours();
  if (hour >= TIME_SLOTS.morning.start && hour < TIME_SLOTS.morning.end) return "morning";
  if (hour >= TIME_SLOTS.afternoon.start && hour < TIME_SLOTS.afternoon.end) return "afternoon";
  return "evening";
}

/** Local time as zero-padded 24h "HH:MM", so values compare as strings. */
export function getClockTime(date: Date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

/** Today at "HH:MM", in seconds since the epoch. */
export function todayAt(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return Math.floor(new Date().setHours(hours, minutes, 0, 0) / 1000);
}

/** "07:30" -> "7:30 AM" */
export function formatClockTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
}

export function getTodayDateString(): string {
  const now = new Date();
  return getDateString(now);
}

export function getDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** "07:00", "07:30" -> "7:00 – 7:30 AM"; both halves say AM/PM if they differ. */
export function formatClockRange(start: string, end: string): string {
  const from = formatClockTime(start);
  const to = formatClockTime(end);
  return `${from.slice(-2) === to.slice(-2) ? from.slice(0, -3) : from} – ${to}`;
}

/**
 * Whether a "complete by" time has passed for the given day. Earlier days count
 * as passed, so going back a day isn't a way around the deadline.
 */
export function isPastDeadline(completeBy: string | null | undefined, dateString: string): boolean {
  if (!completeBy) return false;
  const now = new Date();
  const today = getDateString(now);
  return dateString < today || (dateString === today && getClockTime(now) >= completeBy);
}

export function formatDisplayDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

export function getDayOfWeek(date: Date): DayOfWeek {
  const days: DayOfWeek[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  return days[date.getDay()];
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function getProfileInitial(name: string): string {
  return name.charAt(0).toUpperCase();
}

export function getGreeting(timeSlot: TimeSlot): string {
  return TIME_SLOTS[timeSlot].greeting;
}
