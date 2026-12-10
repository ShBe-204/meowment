import { Link } from "@tanstack/react-router";
import { BookHeart, CalendarDays, CalendarHeart, Check, ChevronDown, Flower2, Link as LinkIcon, ListTodo, PenLine, Plus, RefreshCw, Settings, Sprout, UsersRound, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { dateLabel, daysUntil, todayKey } from "@/lib/meowment/format";
import { canEditActivity } from "@/lib/meowment/rules";
import type { Activity, Member, SpaceData, SpaceSummary } from "@/lib/meowment/types";
import { cn } from "@/lib/utils";
import { ActivityDetail, ActivityForm, whenLabel } from "./activity";
import { AuthButtons } from "./auth-controls";
import { Calendar } from "./calendar";
import { MeadowCats } from "./meadow-cats";
import { MeadowInfo, useGreeting } from "./meadow-info";
import { MeadowScene } from "./meadow-scene";
import { Albums, Friends, InvitePanel, Plans, PrivacyCopy, ProfileDetail, SettingsPanel } from "./panels";
import { PixelCat } from "./pixel-cat";
import { CreateSpaceForm, JoinSpaceForm } from "./space-forms";
import { HomeLink, Sheet } from "./ui";
import type { WorkspaceActions } from "./workspace-types";

type View = "meadow" | "post" | "plans" | "calendar" | "albums" | "friends";
type DialogState =
  | { kind: "activity"; id: string }
  | { kind: "profile"; id: string }
  | { kind: "invite" | "settings" | "create" | "join" | "privacy" }
  | null;

const TABS = [
  { id: "meadow", label: "Meadow", icon: Sprout },
  { id: "post", label: "Post", icon: PenLine },
  { id: "plans", label: "Meowdo", icon: ListTodo },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "albums", label: "Albums", icon: BookHeart },
  { id: "friends", label: "Friends", icon: UsersRound },
] as const;

const PANEL_COPY: Record<Exclude<View, "meadow">, { eyebrow: string; title: string }> = {
  plans: { eyebrow: "ideas today, memories tomorrow", title: "Our Meowdo list." },
  post: { eyebrow: "every good day starts with an idea", title: "A new little adventure." },
  calendar: { eyebrow: "let’s make time for us", title: "Our days, together." },
  friends: { eyebrow: "the people who make this place", title: "Our little circle." },
  albums: { eyebrow: "a place for the moments we keep", title: "Our memory shelf." },
};

export function Workspace({
  data,
  demo,
  spaces,
  refreshing,
  actions,
}: {
  data: SpaceData;
  demo: boolean;
  spaces: SpaceSummary[];
  refreshing: boolean;
  actions: WorkspaceActions;
}) {
  const [view, setView] = useState<View>("meadow");
  const [dialog, setDialog] = useState<DialogState>(null);
  const [switcher, setSwitcher] = useState(false);
  const me = data.members.find((m) => m.is_self);
  const today = todayKey();
  const upcoming =
    data.activities
      .filter((a) => a.scheduled_date && a.status !== "Cancelled" && a.status !== "Completed" && a.scheduled_date >= today)
      .sort((a, b) => (a.scheduled_date ?? "").localeCompare(b.scheduled_date ?? ""))[0] ?? data.activities.find((a) => a.status === "Planned");
  const openIdeas = data.activities.filter((a) => a.status === "Suggested" || a.status === "Planned").length;
  const unread = data.members.reduce((n, m) => n + (m.is_self ? 0 : m.unread), 0);
  const milestone = data.space.milestone_date;
  const milestoneDays = milestone ? daysUntil(milestone) : null;
  const greeting = useGreeting(data.space.id);

  function go(next: View) {
    setView(next);
    setSwitcher(false);
    if (next === "plans" && unread > 0) actions.markSeen();
    else if (!demo) void actions.refresh();
  }
  const openActivity = (a: Activity) => setDialog({ kind: "activity", id: a.id });
  const openMember = (m: Member) => setDialog({ kind: "profile", id: m.id });
  const dialogActivity = dialog?.kind === "activity" ? data.activities.find((a) => a.id === dialog.id) : undefined;
  const dialogMember = dialog?.kind === "profile" ? data.members.find((m) => m.id === dialog.id) : undefined;

  return (
    <div className="relative min-h-dvh">
      <a href="#meow-main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-paper focus:p-2">
        Skip to content
      </a>
      <MeadowScene dim={view !== "meadow"} />
      <MeadowCats members={data.members} onOpen={openMember} interactive={view === "meadow" && !dialog} />

      {/* Layer 3: navigation and floating panels */}
      <header className="fixed inset-x-0 top-0 z-30 p-2">
        <div className="paper-plain mx-auto grid max-w-5xl grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-2 py-1.5 sm:px-3">
          <span className="hidden sm:inline-flex">
            <HomeLink />
          </span>
          <div className="relative min-w-0">
            <button
              className="grid max-w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1.5 rounded-lg border-2 border-border bg-cream px-2 py-1 font-pixel text-base text-ink hover:border-earth"
              aria-expanded={switcher}
              onClick={() => setSwitcher(!switcher)}
            >
              <Sprout size={16} className="text-olive-deep" />
              <span className="truncate">{data.space.name}</span>
              <ChevronDown size={15} />
            </button>
            {switcher && (
              <div className="paper meow-panel-in absolute left-0 top-full z-40 mt-2 w-72 max-w-[calc(100vw-1.5rem)] space-y-1 p-3">
                <p className="eyebrow">your little worlds</p>
                {demo ? (
                  <p className="text-sm">The Sunday Club · fictional demo</p>
                ) : (
                  spaces.map((s) => (
                    <button
                      key={s.id}
                      className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-accent"
                      onClick={async () => {
                        setSwitcher(false);
                        setDialog(null);
                        setView("meadow");
                        try {
                          await actions.switchSpace(s.id);
                        } catch (e) {
                          toast.error(e instanceof Error ? e.message : "That space couldn’t be opened.");
                        }
                      }}
                    >
                      <PixelCat type={s.cat} size={30} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold">{s.name}</span>
                        <span className="block text-xs text-muted-foreground">
                          {s.member_count} {s.member_count === 1 ? "friend" : "friends"}
                        </span>
                      </span>
                      {data.space.id === s.id && <Check size={15} />}
                    </button>
                  ))
                )}
                {!demo && (
                  <>
                    <button className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm font-bold hover:bg-accent" onClick={() => { setSwitcher(false); setDialog({ kind: "create" }); }}>
                      <Plus size={16} />
                      Create a space
                    </button>
                    <button className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm font-bold hover:bg-accent" onClick={() => { setSwitcher(false); setDialog({ kind: "join" }); }}>
                      <LinkIcon size={16} />
                      Join a space
                    </button>
                  </>
                )}
                <Link to="/" className="link-btn block px-2 pt-1 text-sm">
                  Back to the welcome page
                </Link>
              </div>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {demo && <span className="hidden rounded-md bg-blush px-2 py-1 font-pixel text-xs text-ink sm:inline">a demo meadow</span>}
            <span className="hidden items-center gap-1 text-xs font-bold text-muted-foreground md:inline-flex">
              <UsersRound size={14} />
              {data.members.length} {data.members.length === 1 ? "friend" : "friends"}
            </span>
            {!demo && (
              <button className="btn btn-cream p-1.5" aria-label="Refresh space" disabled={refreshing} onClick={() => void actions.refresh()}>
                <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
              </button>
            )}
            {data.space.is_owner && (
              <button className="btn btn-blush px-2 py-1.5 text-sm" onClick={() => setDialog({ kind: "invite" })}>
                <Plus size={15} />
                <span className="hidden sm:inline">Invite friends</span>
                <span className="sm:hidden">Invite</span>
              </button>
            )}
            <button className="btn btn-cream p-1.5" aria-label="Space settings" onClick={() => setDialog({ kind: "settings" })}>
              <Settings size={16} />
            </button>
            {me && (
              <button className="btn btn-cream px-1 py-0.5" aria-label="Your profile" onClick={() => openMember(me)}>
                <PixelCat type={me.cat} size={32} />
              </button>
            )}
          </div>
        </div>
        {demo && (
          <p className="mx-auto mt-1.5 flex w-fit max-w-full items-center gap-1.5 rounded-md border-2 border-bark/50 bg-blush px-2 py-0.5 text-center text-xs font-bold text-ink">
            <Flower2 size={13} className="shrink-0" />
            Fictional demo. Changes reset on reload.
          </p>
        )}
      </header>

      <main id="meow-main" className="relative z-20">
        {view === "meadow" ? (
          <section className={cn("pointer-events-none mx-auto flex max-w-5xl items-start gap-2 px-2", demo ? "pt-24" : "pt-16")}>
            {greeting.phase !== "gone" && (
              <div
                className={cn(
                  "paper-plain relative w-fit min-w-0 py-2 pl-3 pr-10 transition-opacity duration-500 motion-reduce:transition-none",
                  greeting.phase === "fading" ? "opacity-0" : "pointer-events-auto opacity-100",
                )}
              >
                <button className="btn btn-cream absolute right-1.5 top-1.5 p-1" aria-label="Close welcome message" onClick={greeting.dismiss}>
                  <X size={14} />
                </button>
                <p className="eyebrow">a lovely day to be together</p>
                <h1 className="text-xl leading-tight text-ink sm:text-2xl">Our little corner of the world.</h1>
                <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{data.space.description || "The best moments start with a little idea."}</p>
                {milestone && milestoneDays !== null && (
                  <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-md bg-accent px-2 py-0.5 font-pixel text-xs text-ink">
                    <Flower2 size={13} />
                    {milestoneDays > 0
                      ? `${milestoneDays} ${milestoneDays === 1 ? "day" : "days"} until your special day, ${dateLabel(milestone, { month: "short", day: "numeric", year: "numeric" })}`
                      : milestoneDays === 0
                        ? "Your special day is here! ♡"
                        : `Special date: ${dateLabel(milestone, { month: "short", day: "numeric", year: "numeric" })}`}
                  </p>
                )}
              </div>
            )}
            <MeadowInfo
              cards={[
                {
                  id: "next",
                  label: "Our next little adventure",
                  icon: CalendarHeart,
                  eyebrow: "our next little adventure",
                  title: upcoming?.title ?? "What shall we do together?",
                  note: upcoming ? whenLabel(upcoming) : "A lovely idea starts here",
                  onSelect: () => (upcoming ? openActivity(upcoming) : go("post")),
                },
                {
                  id: "meowdo",
                  label: unread > 0 ? `Our Meowdo list, ${unread} new` : "Our Meowdo list",
                  icon: ListTodo,
                  badge: unread,
                  eyebrow: "our meowdo list",
                  title: `${openIdeas} little ${openIdeas === 1 ? "possibility" : "possibilities"}`,
                  note: unread > 0 ? `${unread} new since your last visit` : "Tap a cat to say hello",
                  onSelect: () => go("plans"),
                },
              ]}
            />
          </section>
        ) : (
          <section
            aria-label={PANEL_COPY[view].title}
            className={cn("paper meow-panel-in fixed inset-x-2 mx-auto flex max-w-5xl flex-col overflow-hidden", demo ? "top-[6.25rem] h-[min(calc(100dvh-11.75rem),50rem)]" : "top-[4.25rem] h-[min(calc(100dvh-9.75rem),50rem)]")}
            key={view}
          >
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 border-b-2 border-dashed border-border px-4 pb-2 pt-3 sm:px-6">
              <div className="min-w-0">
                <p className="eyebrow">{PANEL_COPY[view].eyebrow}</p>
                <h1 className="text-2xl leading-tight text-ink sm:text-3xl">{PANEL_COPY[view].title}</h1>
              </div>
              <button className="btn btn-cream p-1.5" aria-label="Return to meadow" onClick={() => go("meadow")}>
                <X size={18} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
              {view === "plans" && <Plans data={data} onOpen={openActivity} onPost={() => go("post")} />}
              {view === "post" && (
                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_15rem]">
                  <ActivityForm
                    onSave={async (values, key) => {
                      await actions.saveActivity(values, undefined, key);
                      toast.success("A new little adventure, added.");
                      setView("plans");
                    }}
                  />
                  <aside className="hidden self-start rounded-xl border-2 border-border bg-cream p-4 text-center lg:block">
                    <div className="flex justify-center">
                      <PixelCat type={me?.cat ?? "orange"} size={96} animate />
                    </div>
                    <h3 className="mt-2 text-lg leading-tight text-ink">A tiny idea can become a favorite memory.</h3>
                    <p className="mt-1 text-sm text-muted-foreground">A café you’ve wanted to try. An unplanned afternoon. Something silly. Something special.</p>
                    <p className="mt-2 font-hand text-xl text-olive-deep">let’s put it on our Meowdo.</p>
                  </aside>
                </div>
              )}
              {view === "calendar" && <Calendar activities={data.activities} members={data.members} onOpen={openActivity} onPost={() => go("post")} />}
              {view === "friends" && <Friends members={data.members} onOpen={openMember} />}
              {view === "albums" && <Albums data={data} onOpen={openActivity} onPlans={() => go("plans")} />}
            </div>
          </section>
        )}
      </main>

      <nav aria-label="Meowment sections" className="fixed inset-x-0 bottom-0 z-30 p-2">
        <div className="paper-plain mx-auto grid max-w-xl grid-cols-6 gap-0.5 p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => go(t.id)}
              aria-current={view === t.id ? "page" : undefined}
              className={cn(
                "relative flex min-w-0 flex-col items-center gap-0.5 rounded-lg px-0.5 py-1.5 font-pixel text-[11px] leading-none transition sm:text-sm",
                view === t.id ? "bg-olive text-primary-foreground shadow-[0_2px_0_0_var(--olive-deep)]" : "text-ink hover:bg-accent",
              )}
            >
              <t.icon size={20} strokeWidth={1.9} />
              <span className="truncate">{t.label}</span>
              {t.id === "plans" && unread > 0 && (
                <span className="absolute right-1 top-0.5 rounded-full border border-bark bg-blush px-1 text-[10px] text-ink" aria-label={`${unread} new ideas`}>
                  {unread}
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="mx-auto mt-0.5 flex w-fit items-center gap-3 rounded-md bg-paper/80 px-2 text-[11px] font-semibold text-ink">
          <span>Little paws, big moments.</span>
          <button className="link-btn" onClick={() => setDialog({ kind: "privacy" })}>
            Privacy
          </button>
        </div>
      </nav>

      {dialog?.kind === "privacy" && (
        <Sheet title="Privacy, in plain words." onClose={() => setDialog(null)}>
          <PrivacyCopy />
        </Sheet>
      )}
      {dialog?.kind === "activity" && dialogActivity && (
        <Sheet title={dialogActivity.title} eyebrow="from our meowdo" wide onClose={() => setDialog(null)}>
          <ActivityDetail
            key={`${dialogActivity.id}-${dialogActivity.version}`}
            activity={dialogActivity}
            members={data.members}
            canEdit={canEditActivity(dialogActivity, me, data.space)}
            onSave={async (values, key) => {
              await actions.saveActivity(values, dialogActivity, key);
              toast.success("Your little plan is updated.");
              setDialog(null);
            }}
            onDelete={async () => {
              await actions.deleteActivity(dialogActivity);
              toast.success("Activity removed.");
              setDialog(null);
            }}
          />
        </Sheet>
      )}
      {dialog?.kind === "profile" && dialogMember && (
        <Sheet title={`${dialogMember.nickname}’s little page`} eyebrow="meadow friend" onClose={() => setDialog(null)}>
          <ProfileDetail
            key={dialogMember.id}
            member={dialogMember}
            activities={data.activities}
            onSave={async (p) => {
              await actions.saveProfile(p);
              toast.success("Your little companion feels more like you.");
              setDialog(null);
            }}
            onActivity={openActivity}
          />
        </Sheet>
      )}
      {dialog?.kind === "invite" && (
        <Sheet title="Bring your people." eyebrow="Meowdy!" onClose={() => setDialog(null)}>
          <InvitePanel spaceId={data.space.id} demo={demo} />
        </Sheet>
      )}
      {dialog?.kind === "create" && (
        <Sheet title="A new little world." eyebrow="Meowdy!" onClose={() => setDialog(null)}>
          <CreateSpaceForm
            onCreated={async (id) => {
              setDialog(null);
              setView("meadow");
              await actions.spaceChanged(id);
              toast.success("Meowdy! Your little world is ready.");
            }}
          />
        </Sheet>
      )}
      {dialog?.kind === "join" && (
        <Sheet title="Meowdy, new friend!" onClose={() => setDialog(null)}>
          <JoinSpaceForm
            onJoined={async (id) => {
              setDialog(null);
              setView("meadow");
              await actions.spaceChanged(id);
              toast.success("Meowdy! You’re in.");
            }}
          />
        </Sheet>
      )}
      {dialog?.kind === "settings" &&
        (me ? (
          <Sheet title="Look after your meadow." onClose={() => setDialog(null)}>
            <SettingsPanel
              data={data}
              me={me}
              demo={demo}
              onRefresh={actions.refresh}
              onClose={() => setDialog(null)}
              onRemoved={async () => {
                setDialog(null);
                setView("meadow");
                await actions.spaceChanged(null);
              }}
            />
          </Sheet>
        ) : null)}
      {demo && view === "meadow" && !dialog && (
        <div className="fixed inset-x-0 bottom-24 z-20 mx-auto hidden w-fit lg:block">
          <div className="paper-plain flex items-center gap-3 px-3 py-2">
            <span className="text-sm font-bold">Like it here? Make a meadow for your own friends.</span>
            <AuthButtons callbackURL="/app" />
          </div>
        </div>
      )}
    </div>
  );
}
