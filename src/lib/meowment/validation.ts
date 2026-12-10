// Client-side copies of the rules the database functions enforce, so people get a
// friendly message before a request is sent. The database stays the authority.
import {
  CAT_TYPES,
  CATEGORIES,
  HEARTS,
  STATUSES,
  type ActivityInput,
  type ActivityStatus,
  type ProfileInput,
} from "./types";

export class AppError extends Error {}

export function text(v: unknown, label: string, max: number, required = false): string {
  const value = v === undefined || v === null ? "" : v;
  if (typeof value !== "string") throw new AppError(`${label} must be text.`);
  const s = value.trim();
  if (required && !s) throw new AppError(`${label} is required.`);
  if (s.length > max) throw new AppError(`${label} must be ${max} characters or fewer.`);
  return s;
}

export function enumValue<T extends string>(v: unknown, choices: readonly T[], label: string): T {
  if (!choices.includes(v as T)) throw new AppError(`Choose a valid ${label}.`);
  return v as T;
}

export function dateOnly(v: unknown): string | null {
  if (v === "" || v === undefined || v === null) return null;
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v) || v < "1900-01-01" || v > "2200-12-31")
    throw new AppError("Choose a valid date between 1900 and 2200.");
  const d = new Date(`${v}T12:00:00Z`);
  if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0, 10) !== v)
    throw new AppError("That date does not exist.");
  return v;
}

export function monthOnly(v: unknown): string | null {
  if (!v) return null;
  if (typeof v !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(v)) throw new AppError("Choose a valid month.");
  dateOnly(`${v}-01`);
  return v;
}

export function timeOnly(v: unknown): string | null {
  if (!v) return null;
  if (typeof v !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) throw new AppError("Choose a valid time.");
  return v;
}

/** Up to five full http(s) links with no embedded credentials; duplicates collapse. */
export function links(v: unknown): string[] {
  if (v === undefined) return [];
  if (!Array.isArray(v) || v.length > 5) throw new AppError("Add up to five inspiration links.");
  const out: string[] = [];
  for (const item of v) {
    const raw = text(item, "Inspiration URL", 2048, true);
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      throw new AppError("Inspiration links must be full http or https URLs.");
    }
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password)
      throw new AppError("Use a safe http or https inspiration URL.");
    if (!out.includes(url.href)) out.push(url.href);
  }
  return out;
}

export function profile(v: Partial<Record<keyof ProfileInput, unknown>>): ProfileInput {
  return {
    nickname: text(v.nickname, "Nickname", 30, true),
    bio: text(v.bio, "Bio", 240),
    cat: enumValue(v.cat, CAT_TYPES, "cat"),
    heart: enumValue(v.heart, HEARTS, "heart"),
  };
}

export function activity(v: Partial<Record<keyof ActivityInput, unknown>>): ActivityInput {
  const scheduled_date = dateOnly(v.scheduled_date);
  const scheduled_time = timeOnly(v.scheduled_time);
  if (scheduled_time && !scheduled_date) throw new AppError("Add a date before choosing a time.");
  return {
    title: text(v.title, "Title", 100, true),
    description: text(v.description, "Description", 3000),
    category: v.category ? enumValue(v.category, CATEGORIES, "category") : "",
    location: text(v.location, "Location", 200),
    preferred_month: monthOnly(v.preferred_month),
    scheduled_date,
    scheduled_time,
    notes: text(v.notes, "Notes", 3000),
    links: links(v.links),
  };
}

export const status = (v: unknown): ActivityStatus => enumValue(v, STATUSES, "status");

/** Pulls the invitation key out of a pasted link, or returns the pasted key itself. */
export function extractInviteToken(value: string): string {
  const trimmed = value.trim();
  try {
    return new URL(trimmed).searchParams.get("invite") || trimmed;
  } catch {
    return trimmed;
  }
}

export function inviteToken(value: string): string {
  const token = extractInviteToken(value);
  if (!/^[a-f0-9]{64}$/.test(token))
    throw new AppError("This invitation is invalid or has expired. Ask your friend for a fresh link.");
  return token;
}
