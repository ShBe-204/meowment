import { Sprout } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { api } from "@/lib/meowment/api";
import { newRequestKey } from "@/lib/meowment/format";
import type { ProfileInput } from "@/lib/meowment/types";
import { dateOnly, inviteToken, profile as checkProfile, text } from "@/lib/meowment/validation";
import { ProfileFields, blankProfile } from "./profile-fields";
import { Divider, ErrorLine, FieldLabel } from "./ui";

const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");

export function CreateSpaceForm({ onCreated }: { onCreated: (spaceId: string) => Promise<void> | void }) {
  const [profile, setProfile] = useState<ProfileInput>(blankProfile);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [milestone, setMilestone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // One key per form: pressing the button twice never plants two meadows.
  const [key] = useState(newRequestKey);
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        setError("");
        try {
          const space = {
            name: text(name, "Space name", 60, true),
            description: text(description, "Description", 500),
            milestone_date: dateOnly(milestone),
          };
          const id = await api.createSpace(space, checkProfile(profile), key);
          await onCreated(id);
        } catch (err) {
          setError(message(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      <FieldLabel label="A name for your space">
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Our little corner" maxLength={60} required />
      </FieldLabel>
      <FieldLabel label="A few words about your people" hint="optional">
        <textarea className="field" value={description} onChange={(e) => setDescription(e.target.value)} rows={2} maxLength={500} placeholder="A little more time together." />
      </FieldLabel>
      <FieldLabel label="A special date" hint="optional" help="A graduation, anniversary, or any day you're looking forward to together.">
        <input className="field" type="date" min="1900-01-01" max="2200-12-31" value={milestone} onChange={(e) => setMilestone(e.target.value)} />
      </FieldLabel>
      <Divider>and a little about you</Divider>
      <ProfileFields value={profile} onChange={setProfile} />
      <ErrorLine message={error} />
      <button className="btn btn-primary w-full" disabled={busy}>
        <Sprout size={17} />
        {busy ? "Planting your meadow…" : "Create our meadow"}
      </button>
      <p className="text-center text-xs text-muted-foreground">
        Your meadow begins with just your cat. Invite friends when you’re ready.
      </p>
    </form>
  );
}

export function JoinSpaceForm({
  token = "",
  onJoined,
}: {
  token?: string;
  onJoined: (spaceId: string) => Promise<void> | void;
}) {
  const [input, setInput] = useState(token);
  const [profile, setProfile] = useState<ProfileInput>(blankProfile);
  const [invite, setInvite] = useState<{ name: string; description: string; member_space_id: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const checked = useRef(false);

  async function inspect(value: string) {
    setBusy(true);
    setError("");
    try {
      setInvite(await api.inspectInvitation(inviteToken(value)));
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (token && !checked.current) {
      checked.current = true;
      void inspect(token);
    }
  }, [token]);

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        if (!invite) return inspect(input);
        if (invite.member_space_id) return onJoined(invite.member_space_id);
        setBusy(true);
        setError("");
        try {
          const result = await api.join(inviteToken(input), checkProfile(profile));
          await onJoined(result.space_id);
        } catch (err) {
          setError(message(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      {!invite ? (
        <>
          <FieldLabel label="Your friend’s invitation">
            <input className="field" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Paste an invitation link" required maxLength={2048} />
          </FieldLabel>
          <p className="text-xs text-muted-foreground">
            An invitation is your little key. Only join if you trust the person who shared it.
          </p>
        </>
      ) : (
        <>
          <div className="flex items-start gap-3 rounded-xl border-2 border-olive/50 bg-accent p-3">
            <Sprout size={22} className="mt-1 shrink-0 text-olive-deep" />
            <div className="min-w-0">
              <p className="eyebrow">you’re invited to</p>
              <h3 className="text-xl text-ink [overflow-wrap:anywhere]">{invite.name}</h3>
              {invite.description && <p className="text-sm text-muted-foreground">{invite.description}</p>}
            </div>
          </div>
          {invite.member_space_id ? (
            <p className="text-sm font-semibold text-ink">Your cat already lives in this meadow.</p>
          ) : (
            <ProfileFields value={profile} onChange={setProfile} />
          )}
        </>
      )}
      <ErrorLine message={error} />
      <button className="btn btn-primary w-full" disabled={busy}>
        {busy ? "Opening the garden gate…" : !invite ? "Check invitation" : invite.member_space_id ? "Enter the meadow" : "Join my friends"}
      </button>
    </form>
  );
}
