import { useRouter } from "@tanstack/react-router";
import { BookHeart, Check, Copy, Link as LinkIcon, LogOut, UserRoundCog } from "lucide-react";
import { useEffect, useState } from "react";

import { lovable } from "@/integrations/lovable-client";
import { api } from "@/lib/meowment/api";
import { dateLabel, monthLabel } from "@/lib/meowment/format";
import { CATEGORIES, STATUSES, type Activity, type InvitationRow, type Member, type ProfileInput, type SpaceData } from "@/lib/meowment/types";
import { dateOnly, profile as checkProfile, text } from "@/lib/meowment/validation";
import { ActivityCard, whenLabel } from "./activity";
import { AuthButtons } from "./auth-controls";
import { PixelCat } from "./pixel-cat";
import { ProfileFields } from "./profile-fields";
import { Divider, Empty, ErrorLine, FieldLabel, PixelHeart, StatusBadge } from "./ui";

const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");

/* ---------- Meowdo list ---------- */
export function Plans({ data, onOpen, onPost }: { data: SpaceData; onOpen: (a: Activity) => void; onPost: () => void }) {
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [contributor, setContributor] = useState("");
  const [month, setMonth] = useState("");
  const [sort, setSort] = useState<"newest" | "date">("newest");
  const months = [...new Set(data.activities.flatMap((a) => [a.scheduled_date?.slice(0, 7), a.preferred_month].filter((x): x is string => !!x)))].sort();
  const shown = data.activities
    .filter(
      (a) =>
        (!status || a.status === status) &&
        (!category || a.category === category) &&
        (!contributor || a.author_id === contributor) &&
        (!month || a.scheduled_date?.slice(0, 7) === month || a.preferred_month === month),
    )
    .sort((a, b) =>
      sort === "newest"
        ? b.created_at.localeCompare(a.created_at)
        : (a.scheduled_date ?? `${a.preferred_month ?? "9999-99"}-99`).localeCompare(b.scheduled_date ?? `${b.preferred_month ?? "9999-99"}-99`),
    );
  const filtered = !!(status || category || contributor || month);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <select className="field text-sm" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Every status</option>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select className="field text-sm" aria-label="Filter by month" value={month} onChange={(e) => setMonth(e.target.value)}>
          <option value="">Any month</option>
          {months.map((m) => (
            <option key={m} value={m}>
              {monthLabel(m)}
            </option>
          ))}
        </select>
        <select className="field text-sm" aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Every category</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select className="field text-sm" aria-label="Filter by contributor" value={contributor} onChange={(e) => setContributor(e.target.value)}>
          <option value="">Everyone</option>
          {data.members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nickname}
            </option>
          ))}
        </select>
        <select className="field col-span-2 text-sm sm:col-span-1" aria-label="Sort activities" value={sort} onChange={(e) => setSort(e.target.value === "date" ? "date" : "newest")}>
          <option value="newest">Newest first</option>
          <option value="date">By date</option>
        </select>
      </div>
      {shown.length ? (
        <div className="grid gap-5 px-1 pt-2 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((a, i) => (
            <ActivityCard key={a.id} activity={a} members={data.members} onOpen={onOpen} index={i} />
          ))}
        </div>
      ) : filtered ? (
        <Empty title="Nothing matches those filters.">Try loosening one of them.</Empty>
      ) : (
        <Empty
          title="Your Meowdo is waiting."
          action={
            <button className="btn btn-primary" onClick={onPost}>
              Share the first idea
            </button>
          }
        >
          Every little adventure starts with one idea.
        </Empty>
      )}
    </div>
  );
}

/* ---------- Friends ---------- */
export function Friends({ members, onOpen }: { members: Member[]; onOpen: (m: Member) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {members.map((m) => (
        <button key={m.id} onClick={() => onOpen(m)} className="relative rounded-xl border-2 border-bark/60 bg-paper p-3 text-center shadow-[0_4px_0_0_color-mix(in_oklab,var(--bark)_40%,transparent)] transition hover:-translate-y-0.5">
          <PixelHeart color={m.heart} size={18} className="absolute right-3 top-3" />
          <div className="mx-auto flex h-20 w-24 items-end justify-center rounded-lg bg-accent pb-1">
            <PixelCat type={m.cat} size={72} animate />
          </div>
          <h3 className="mt-2 flex items-center justify-center gap-1.5 text-lg text-ink">
            <span className="truncate">{m.nickname}</span>
            {m.is_self && <span className="rounded-sm bg-meadow px-1 font-pixel text-xs">you</span>}
          </h3>
          <p className="line-clamp-2 text-sm text-muted-foreground">{m.bio || "Making room for more memories."}</p>
          <p className="mt-1 font-pixel text-xs text-olive-deep">
            {m.contributions} {m.contributions === 1 ? "little idea" : "little ideas"} shared{m.is_owner ? " · Meadow keeper" : ""}
          </p>
        </button>
      ))}
    </div>
  );
}

/* ---------- Memory shelf (albums) ---------- */
export function Albums({ data, onOpen, onPlans }: { data: SpaceData; onOpen: (a: Activity) => void; onPlans: () => void }) {
  const done = data.activities.filter((a) => a.status === "Completed");
  const groups = new Map<string, Activity[]>();
  for (const a of done) {
    const key = a.scheduled_date?.slice(0, 7) ?? a.preferred_month ?? "someday";
    groups.set(key, [...(groups.get(key) ?? []), a]);
  }
  const keys = [...groups.keys()].sort().reverse();
  return (
    <div className="space-y-5">
      <p className="rounded-lg border-2 border-border bg-cream px-3 py-2 text-sm text-muted-foreground">
        Every activity you mark as <strong>Completed</strong> lands here as a page. Photo uploads aren’t part of Meowment yet.
      </p>
      {keys.length === 0 ? (
        <Empty
          title="The shelf is still empty."
          action={
            <button className="btn btn-blush" onClick={onPlans}>
              Visit our Meowdo
            </button>
          }
        >
          Finish a plan together and its page appears here.
        </Empty>
      ) : (
        keys.map((key) => (
          <section key={key}>
            <h3 className="flex items-center gap-2 text-xl text-ink">
              <BookHeart size={20} className="text-olive-deep" />
              {key === "someday" ? "Undated memories" : monthLabel(key)}
            </h3>
            <div className="mt-3 grid gap-4 px-1 sm:grid-cols-2 lg:grid-cols-3">
              {(groups.get(key) ?? []).map((a, i) => {
                const m = data.members.find((x) => x.id === a.author_id);
                return (
                  <button key={a.id} onClick={() => onOpen(a)} className={`rounded-sm border-2 border-bark/50 bg-white p-2 pb-3 text-left shadow-[0_5px_0_0_color-mix(in_oklab,var(--bark)_35%,transparent)] transition hover:rotate-0 ${i % 2 ? "rotate-1" : "-rotate-1"}`}>
                    <div className="flex h-24 items-end justify-center gap-2 bg-meadow/70 pb-1">
                      {m ? <PixelCat type={m.cat} size={68} pose="sit" /> : <BookHeart size={40} className="mb-4 text-paper" />}
                    </div>
                    <p className="mt-2 font-hand text-xl leading-tight text-ink [overflow-wrap:anywhere]">{a.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {whenLabel(a)} · {m?.nickname ?? "Former friend"}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

/* ---------- Character profile ---------- */
export function ProfileDetail({ member: m, activities, onSave, onActivity }: { member: Member; activities: Activity[]; onSave: (p: ProfileInput) => Promise<void>; onActivity: (a: Activity) => void }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState<ProfileInput>({ nickname: m.nickname, bio: m.bio, cat: m.cat, heart: m.heart });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const contributions = activities.filter((a) => a.author_id === m.id);
  if (editing)
    return (
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          setBusy(true);
          setError("");
          try {
            await onSave(checkProfile(value));
          } catch (err) {
            setError(message(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <ProfileFields value={value} onChange={setValue} />
        <FieldLabel label="A little about you" hint="optional">
          <textarea className="field" value={value.bio} maxLength={240} rows={3} onChange={(e) => setValue({ ...value, bio: e.target.value })} />
        </FieldLabel>
        <ErrorLine message={error} />
        <div className="flex items-center gap-3">
          <button disabled={busy} className="btn btn-primary">
            {busy ? "Saving…" : "Save my profile"}
          </button>
          <button type="button" className="link-btn" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </div>
      </form>
    );
  return (
    <div className="space-y-4">
      <div className="rounded-xl border-2 border-bark/60 bg-accent p-4 text-center">
        <div className="relative mx-auto flex h-28 w-36 items-end justify-center">
          <PixelCat type={m.cat} size={120} animate />
          <PixelHeart color={m.heart} size={24} className="meow-bob absolute right-0 top-0" />
        </div>
        <h3 className="mt-2 flex items-center justify-center gap-2 text-2xl text-ink">
          <span className="[overflow-wrap:anywhere]">{m.nickname}</span>
          {m.is_self && <span className="rounded-sm bg-meadow px-1.5 font-pixel text-sm">you</span>}
        </h3>
        <p className="font-hand text-xl leading-tight text-ink [overflow-wrap:anywhere]">{m.bio || "Collecting little moments with good people."}</p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[
            [m.is_owner ? "Keeper" : "Friend", "of this meadow"],
            [String(contributions.length), contributions.length === 1 ? "idea shared" : "ideas shared"],
            [new Date(m.joined_at).toLocaleDateString("en", { month: "short", year: "numeric" }), "joined"],
          ].map(([big, small]) => (
            <div key={small} className="rounded-lg border-2 border-bark/40 bg-paper px-1 py-1.5">
              <p className="truncate font-pixel text-base text-ink">{big}</p>
              <p className="text-[11px] text-muted-foreground">{small}</p>
            </div>
          ))}
        </div>
      </div>
      {m.is_self && (
        <button className="btn btn-blush w-full" onClick={() => setEditing(true)}>
          Edit my little profile
        </button>
      )}
      <Divider>things {m.is_self ? "I’ve" : `${m.nickname} has`} dreamed up</Divider>
      {contributions.length ? (
        <div className="space-y-2">
          {contributions.map((a) => (
            <button key={a.id} onClick={() => onActivity(a)} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border-2 border-border bg-paper px-3 py-2 text-left hover:border-earth">
              <span className="truncate text-sm font-bold">{a.title}</span>
              <StatusBadge status={a.status} />
            </button>
          ))}
        </div>
      ) : (
        <p className="text-center text-sm text-muted-foreground">No ideas yet. Every little adventure starts somewhere.</p>
      )}
    </div>
  );
}

/* ---------- Invitations (owner only) ---------- */
export function InvitePanel({ spaceId, demo }: { spaceId: string; demo: boolean }) {
  const [invitations, setInvitations] = useState<InvitationRow[]>([]);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const refresh = async () => setInvitations(await api.invitations(spaceId));
  useEffect(() => {
    if (!demo) refresh().catch((e) => setError(message(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo, spaceId]);
  if (demo)
    return (
      <div className="space-y-3">
        <p className="text-sm">This meadow is an isolated demo with fictional friends. Create your own private space to invite real people.</p>
        <AuthButtons callbackURL="/app" />
      </div>
    );
  const nowIso = new Date().toISOString();
  return (
    <div className="space-y-4">
      <p className="text-sm">Meowdy! There’s room for your favorite people. Invitation links can be reused for seven days, or until you revoke them.</p>
      <button
        className="btn btn-primary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            const invite = await api.createInvitation(spaceId);
            setLink(`${window.location.origin}/join?invite=${invite.token}`);
            setCopied(false);
            await refresh();
          } catch (e) {
            setError(message(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        <LinkIcon size={16} />
        {busy ? "Making a little key…" : "Create invitation link"}
      </button>
      {link && (
        <div className="space-y-2 rounded-xl border-2 border-olive/50 bg-accent p-3">
          <FieldLabel label="Share this link privately">
            <input className="field text-xs" readOnly value={link} onFocus={(e) => e.target.select()} />
          </FieldLabel>
          <button
            className="btn btn-cream text-sm"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(link);
                setCopied(true);
              } catch {
                setError("Select the invitation link above and copy it manually.");
              }
            }}
          >
            {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "Copied" : "Copy link"}
          </button>
          <p className="text-xs text-muted-foreground">Copy it now. Only a secure fingerprint is stored, so this link can’t be shown again later.</p>
        </div>
      )}
      <ErrorLine message={error} />
      <h4 className="font-pixel text-lg text-ink">Your invitation keys</h4>
      {invitations.length ? (
        <ul className="space-y-2">
          {invitations.map((i) => {
            const active = !i.revoked_at && i.expires_at > nowIso;
            return (
              <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border-2 border-border bg-paper px-3 py-2 text-sm">
                <span>
                  <strong>{active ? "Active invitation" : i.revoked_at ? "Revoked" : "Expired"}</strong>
                  <span className="block text-xs text-muted-foreground">
                    {active ? "Expires " : "Created "}
                    {new Date(active ? i.expires_at : i.created_at).toLocaleDateString()}
                  </span>
                </span>
                {active && (
                  <button
                    className="link-btn text-destructive"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await api.revokeInvitation(i.id);
                        setLink("");
                        await refresh();
                      } catch (e) {
                        setError(message(e));
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    Revoke
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No invitations created yet.</p>
      )}
    </div>
  );
}

/* ---------- Space settings, membership and account ---------- */
export function SettingsPanel({
  data,
  me,
  demo,
  onRefresh,
  onClose,
  onRemoved,
}: {
  data: SpaceData;
  me: Member;
  demo: boolean;
  onRefresh: () => Promise<void>;
  onClose: () => void;
  onRemoved: () => Promise<void>;
}) {
  const router = useRouter();
  const { data: session } = lovable.auth.useSession();
  const [name, setName] = useState(data.space.name);
  const [description, setDescription] = useState(data.space.description);
  const [milestone, setMilestone] = useState(data.space.milestone_date ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState("");

  async function action(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  const signOut = () => {
    void lovable.auth.signOut({ callbackURL: "/" }).then(async ({ error: failure }) => {
      if (failure) {
        setError("Signing out didn’t finish. Please try again.");
        return;
      }
      await router.invalidate();
      await router.navigate({ to: "/" });
    });
  };

  if (demo)
    return (
      <div className="space-y-3">
        <p className="text-sm">The Sunday Club is a fictional demo. Your real space has profile, membership, invitation and account controls here.</p>
        <AuthButtons callbackURL="/app" />
      </div>
    );

  return (
    <div className="space-y-4">
      {data.space.is_owner && (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            void action(async () => {
              await api.updateSpace(data.space.id, {
                name: text(name, "Space name", 60, true),
                description: text(description, "Description", 500),
                milestone_date: dateOnly(milestone),
              });
              await onRefresh();
              onClose();
            });
          }}
        >
          <FieldLabel label="Space name">
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
          </FieldLabel>
          <FieldLabel label="Description" hint="optional">
            <textarea className="field" value={description} rows={2} maxLength={500} onChange={(e) => setDescription(e.target.value)} />
          </FieldLabel>
          <FieldLabel label="A special date" hint="optional" help="A graduation, anniversary, or any day you're looking forward to together.">
            <input className="field" type="date" min="1900-01-01" max="2200-12-31" value={milestone} onChange={(e) => setMilestone(e.target.value)} />
          </FieldLabel>
          <button className="btn btn-primary" disabled={busy}>
            Save space details
          </button>
        </form>
      )}
      {data.space.is_owner && data.members.length > 1 && (
        <>
          <Divider>friends in this meadow</Divider>
          <ul className="space-y-2">
            {data.members
              .filter((m) => !m.is_self)
              .map((m) => (
                <li key={m.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-lg border-2 border-border bg-paper px-3 py-1.5 text-sm">
                  <PixelCat type={m.cat} size={30} />
                  <span className="truncate font-bold">{m.nickname}</span>
                  {confirm === `member-${m.id}` ? (
                    <span className="flex gap-2">
                      <button
                        disabled={busy}
                        className="link-btn text-destructive"
                        onClick={() =>
                          action(async () => {
                            await api.removeMember(m.id);
                            setConfirm("");
                            await onRefresh();
                          })
                        }
                      >
                        Confirm remove
                      </button>
                      <button className="link-btn" onClick={() => setConfirm("")}>
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button className="link-btn text-destructive" onClick={() => setConfirm(`member-${m.id}`)}>
                      Remove
                    </button>
                  )}
                </li>
              ))}
          </ul>
        </>
      )}
      <Divider>account &amp; membership</Divider>
      {session?.user && (
        <p className="text-sm text-muted-foreground">
          Signed in as <strong className="text-ink [overflow-wrap:anywhere]">{session.user.name ?? session.user.email ?? "your account"}</strong>. Only you can see this.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-cream text-sm" onClick={signOut}>
          <LogOut size={16} />
          Sign out
        </button>
        <button
          className="btn btn-cream text-sm"
          onClick={() => {
            const { error: failure } = lovable.auth.openAccount({ locale: "en" });
            if (failure) setError("Your account page couldn’t be opened. Please try again.");
          }}
        >
          <UserRoundCog size={16} />
          Manage account
        </button>
      </div>
      <div className="rounded-xl border-2 border-destructive/30 bg-destructive/5 p-3">
        <h4 className="font-pixel text-base text-ink">{data.space.is_owner ? "Delete this space" : "Leave this meadow"}</h4>
        <p className="text-sm text-muted-foreground">
          {data.space.is_owner
            ? "Deletes this space, its profiles, invitations, and all shared activities. This cannot be undone."
            : "Removes your profile and cat from this space. Shared activities remain, credited to “Former friend.”"}
        </p>
        {confirm === "space" ? (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button
              className="btn btn-danger text-sm"
              disabled={busy}
              onClick={() =>
                action(async () => {
                  if (data.space.is_owner) await api.deleteSpace(data.space.id);
                  else await api.removeMember(me.id);
                  await onRemoved();
                })
              }
            >
              Confirm {data.space.is_owner ? "delete" : "leave"}
            </button>
            <button className="link-btn" onClick={() => setConfirm("")}>
              Cancel
            </button>
          </div>
        ) : (
          <button className="link-btn mt-1 text-destructive" onClick={() => setConfirm("space")}>
            {data.space.is_owner ? "Delete space" : "Leave space"}
          </button>
        )}
      </div>
      <div className="rounded-xl border-2 border-destructive/30 bg-destructive/5 p-3">
        <h4 className="font-pixel text-base text-ink">Delete all my Meowment data</h4>
        <p className="text-sm text-muted-foreground">
          Deletes all your cat profiles and every space you own, including their shared plans. Your activities in other people’s spaces remain without your profile. Your sign-in itself is managed under Manage account.
        </p>
        {confirm === "account" ? (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button
              className="btn btn-danger text-sm"
              disabled={busy}
              onClick={() =>
                action(async () => {
                  await api.deleteMyData();
                  await onRemoved();
                })
              }
            >
              Delete my data and owned spaces
            </button>
            <button className="link-btn" onClick={() => setConfirm("")}>
              Cancel
            </button>
          </div>
        ) : (
          <button className="link-btn mt-1 text-destructive" onClick={() => setConfirm("account")}>
            Delete my Meowment data
          </button>
        )}
      </div>
      <ErrorLine message={error} />
    </div>
  );
}

export function PrivacyCopy() {
  return (
    <div className="space-y-3 text-sm">
      <p>Meowment uses your sign-in only to keep private spaces private. It stores an internal account identifier, your memberships, the profiles you choose, invitations, and activities.</p>
      <p>Your friends see your nickname, bio, cat, favorite heart, and shared plans. Meowment never shows your email address to other members.</p>
      <p>Space members can see the space’s shared content. Owners can manage invitations, remove members, and delete their space. Invitations expire after seven days and can be revoked earlier.</p>
      <p>Leaving removes your member profile and cat. Your activities stay for your friends, credited to “Former friend.” Deleting your Meowment data removes your profiles and the spaces you own.</p>
      <p>Inspiration links open on their own websites. Demo friends and activities are fictional, isolated, and reset on reload. No AI features, image uploads, or tracking analytics are included.</p>
    </div>
  );
}

export { dateLabel };
