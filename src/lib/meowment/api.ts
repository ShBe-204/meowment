// Every read and write goes through a checked database function, called as the
// signed-in user. Nothing here trusts an id from the browser as proof of identity.
import { supabase } from "@/integrations/supabase/client";
import type {
  ActivityInput,
  ActivityStatus,
  InvitationRow,
  ProfileInput,
  SessionData,
  SpaceData,
  SpaceInput,
} from "./types";

const GENERIC = "Something went wrong saving your meadow. Please try again.";

function unwrap<T>(result: { data: unknown; error: { message: string; code?: string } | null }): T {
  if (result.error) {
    // P0001 is a rule the database raised on purpose, written for people to read.
    if (result.error.code === "P0001") throw new Error(result.error.message);
    console.error("Meowment request failed", result.error);
    throw new Error(GENERIC);
  }
  return result.data as T;
}

export type ActivityChanges = Partial<ActivityInput> & { status?: ActivityStatus };

export const api = {
  session: async () => unwrap<SessionData>(await supabase.rpc("get_session")),
  space: async (id: string) => unwrap<SpaceData>(await supabase.rpc("get_space", { p_space_id: id })),
  markSeen: async (id: string) => unwrap<null>(await supabase.rpc("mark_space_seen", { p_space_id: id })),
  createSpace: async (space: SpaceInput, profile: ProfileInput, requestKey: string) =>
    unwrap<string>(
      await supabase.rpc("create_space", {
        p_name: space.name,
        p_description: space.description,
        p_milestone_date: space.milestone_date ?? "",
        p_nickname: profile.nickname,
        p_bio: profile.bio,
        p_cat: profile.cat,
        p_heart: profile.heart,
        p_request_key: requestKey,
      }),
    ),
  selectSpace: async (id: string) => unwrap<null>(await supabase.rpc("select_space", { p_space_id: id })),
  updateSpace: async (id: string, space: SpaceInput) =>
    unwrap<null>(
      await supabase.rpc("update_space", {
        p_space_id: id,
        p_name: space.name,
        p_description: space.description,
        p_milestone_date: space.milestone_date ?? "",
      }),
    ),
  deleteSpace: async (id: string) => unwrap<null>(await supabase.rpc("delete_space", { p_space_id: id })),
  invitations: async (spaceId: string) =>
    unwrap<InvitationRow[]>(
      await supabase
        .from("invitations")
        .select("id, created_at, expires_at, revoked_at")
        .eq("space_id", spaceId)
        .order("created_at", { ascending: false }),
    ),
  createInvitation: async (spaceId: string) =>
    unwrap<{ id: string; token: string; expires_at: string }>(
      await supabase.rpc("create_invitation", { p_space_id: spaceId }),
    ),
  revokeInvitation: async (id: string) =>
    unwrap<null>(await supabase.rpc("revoke_invitation", { p_invitation_id: id })),
  inspectInvitation: async (token: string) =>
    unwrap<{ name: string; description: string; member_space_id: string | null }>(
      await supabase.rpc("inspect_invitation", { p_token: token }),
    ),
  join: async (token: string, profile: ProfileInput) =>
    unwrap<{ space_id: string; joined: boolean }>(
      await supabase.rpc("join_space", {
        p_token: token,
        p_nickname: profile.nickname,
        p_bio: profile.bio,
        p_cat: profile.cat,
        p_heart: profile.heart,
      }),
    ),
  updateProfile: async (spaceId: string, profile: ProfileInput) =>
    unwrap<null>(
      await supabase.rpc("update_profile", {
        p_space_id: spaceId,
        p_nickname: profile.nickname,
        p_bio: profile.bio,
        p_cat: profile.cat,
        p_heart: profile.heart,
      }),
    ),
  removeMember: async (memberId: string) =>
    unwrap<null>(await supabase.rpc("remove_member", { p_member_id: memberId })),
  deleteMyData: async () => unwrap<null>(await supabase.rpc("delete_my_data")),
  createActivity: async (spaceId: string, activity: ActivityInput, requestKey: string) =>
    unwrap<string>(
      await supabase.rpc("create_activity", {
        p_space_id: spaceId,
        p_activity: { ...activity },
        p_request_key: requestKey,
      }),
    ),
  updateActivity: async (id: string, version: number, changes: ActivityChanges) =>
    unwrap<null>(
      await supabase.rpc("update_activity", { p_activity_id: id, p_version: version, p_changes: { ...changes } }),
    ),
  deleteActivity: async (id: string) => unwrap<null>(await supabase.rpc("delete_activity", { p_activity_id: id })),
};
