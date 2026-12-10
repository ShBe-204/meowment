// Date-only strings ("2026-05-18") are formatted at noon UTC so they never shift a day.
export function dateLabel(
  date: string,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" },
): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en", { ...options, timeZone: "UTC" });
}

export function monthLabel(month: string): string {
  return new Date(`${month}-01T12:00:00Z`).toLocaleDateString("en", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function todayKey(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/** Whole days from today until a date-only value (negative when it has passed). */
export function daysUntil(date: string, now = new Date()): number {
  const target = Date.parse(`${date}T12:00:00Z`);
  const today = Date.parse(`${todayKey(now)}T12:00:00Z`);
  return Math.round((target - today) / 86400000);
}

export function newRequestKey(): string {
  return crypto.randomUUID();
}
