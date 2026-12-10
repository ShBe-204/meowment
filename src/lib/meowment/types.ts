export const CAT_TYPES = ["white", "orange", "black", "gray", "calico", "siamese"] as const;
export const HEARTS = ["pink", "green", "blue", "yellow", "purple", "red"] as const;
export const CATEGORIES = [
  "Food and cafes",
  "Outdoors",
  "Creative activities",
  "Photography",
  "Graduation",
  "Entertainment",
  "Travel",
  "Other",
] as const;
export const STATUSES = ["Suggested", "Planned", "Completed", "Cancelled"] as const;

export type CatType = (typeof CAT_TYPES)[number];
export type Heart = (typeof HEARTS)[number];
export type ActivityStatus = (typeof STATUSES)[number];

export const CAT_LABELS: Record<CatType, string> = {
  white: "White",
  orange: "Orange tabby",
  black: "Black",
  gray: "Gray",
  calico: "Calico",
  siamese: "Siamese",
};

export interface Member {
  id: string;
  nickname: string;
  bio: string;
  cat: CatType;
  heart: Heart;
  joined_at: string;
  is_self: boolean;
  is_owner: boolean;
  contributions: number;
  /** Activities this member posted since the viewer last opened Meowdo. */
  unread: number;
}
export interface Space {
  id: string;
  name: string;
  description: string;
  milestone_date: string | null;
  created_at: string;
  is_owner: boolean;
}
export interface Activity {
  id: string;
  space_id: string;
  author_id: string | null;
  title: string;
  description: string;
  category: string;
  location: string;
  preferred_month: string | null;
  scheduled_date: string | null;
  scheduled_time: string | null;
  notes: string;
  status: ActivityStatus;
  created_at: string;
  updated_at: string;
  version: number;
  links: string[];
}
export interface SpaceData {
  space: Space;
  members: Member[];
  activities: Activity[];
}
export interface SpaceSummary {
  id: string;
  name: string;
  cat: CatType;
  nickname: string;
  member_count: number;
}
export interface SessionData {
  spaces: SpaceSummary[];
  last_space_id: string | null;
}
export interface ProfileInput {
  nickname: string;
  bio: string;
  cat: CatType;
  heart: Heart;
}
export interface ActivityInput {
  title: string;
  description: string;
  category: string;
  location: string;
  preferred_month: string | null;
  scheduled_date: string | null;
  scheduled_time: string | null;
  notes: string;
  links: string[];
}
export interface InvitationRow {
  id: string;
  created_at: string;
  expires_at: string;
  revoked_at: string | null;
}
export interface SpaceInput {
  name: string;
  description: string;
  milestone_date: string | null;
}
