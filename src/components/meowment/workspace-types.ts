import type { Activity, ActivityInput, ActivityStatus, ProfileInput } from "@/lib/meowment/types";

export type ActivityValues = ActivityInput & { status?: ActivityStatus };

export interface WorkspaceActions {
  saveActivity(values: ActivityValues, existing: Activity | undefined, requestKey: string): Promise<void>;
  deleteActivity(activity: Activity): Promise<void>;
  saveProfile(profile: ProfileInput): Promise<void>;
  refresh(): Promise<void>;
  /** Marks every idea in this space as seen by the viewer. */
  markSeen(): void;
  switchSpace(id: string): Promise<void>;
  /** After creating or joining a space (its id), or leaving / deleting one (null). */
  spaceChanged(id: string | null): Promise<void>;
}
