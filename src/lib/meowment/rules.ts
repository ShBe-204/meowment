import type { ActivityChanges } from "./api";
import type { Activity, Member, Space } from "./types";

/** The author of an activity or the space owner may edit its content or delete it. */
export function canEditActivity(activity: Activity, me: Member | undefined, space: Space): boolean {
  return space.is_owner || (!!me && activity.author_id === me.id);
}

/** Everyone else in the space may only change the status and the scheduling. */
export function planningOnlyChanges(changes: ActivityChanges): ActivityChanges {
  const out: ActivityChanges = {};
  if (changes.status !== undefined) out.status = changes.status;
  if (changes.scheduled_date !== undefined) out.scheduled_date = changes.scheduled_date;
  if (changes.scheduled_time !== undefined) out.scheduled_time = changes.scheduled_time;
  if (changes.preferred_month !== undefined) out.preferred_month = changes.preferred_month;
  return out;
}
