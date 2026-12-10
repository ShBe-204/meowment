import { CalendarDays, ExternalLink, Link as LinkIcon, MapPin } from "lucide-react";
import { useState, type FormEvent } from "react";

import { dateLabel, monthLabel, newRequestKey } from "@/lib/meowment/format";
import { CATEGORIES, STATUSES, type Activity, type ActivityInput, type ActivityStatus, type Member } from "@/lib/meowment/types";
import { activity as checkActivity } from "@/lib/meowment/validation";
import { cn } from "@/lib/utils";
import { PixelCat } from "./pixel-cat";
import { Divider, ErrorLine, FieldLabel, StatusBadge } from "./ui";
import type { ActivityValues } from "./workspace-types";

const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");

export function whenLabel(a: Activity, long = false): string {
  if (a.scheduled_date)
    return (
      dateLabel(a.scheduled_date, long ? { weekday: "long", month: "long", day: "numeric", year: "numeric" } : { weekday: "short", month: "short", day: "numeric" }) +
      (a.scheduled_time ? ` · ${a.scheduled_time}` : "")
    );
  if (a.preferred_month) return monthLabel(a.preferred_month);
  return "Someday together";
}

const TILTS = ["-rotate-1", "rotate-1", "rotate-0"];
const TONES = ["bg-paper", "bg-[oklch(0.975_0.03_122)]", "bg-[oklch(0.97_0.025_10)]"];

/** A scrapbook-style card for the Meowdo list. */
export function ActivityCard({ activity: a, members, onOpen, index = 0 }: { activity: Activity; members: Member[]; onOpen: (a: Activity) => void; index?: number }) {
  const m = members.find((x) => x.id === a.author_id);
  return (
    <article
      className={cn(
        "relative rounded-xl border-2 border-bark/60 p-3 pt-4 shadow-[0_4px_0_0_color-mix(in_oklab,var(--bark)_40%,transparent)] transition hover:rotate-0 hover:-translate-y-0.5",
        TILTS[index % 3],
        TONES[index % 3],
        a.status === "Cancelled" && "opacity-70",
      )}
    >
      <span className="tape" />
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <span className="flex min-w-0 items-center gap-1.5 text-xs font-bold text-muted-foreground">
          {m && <PixelCat type={m.cat} size={30} />}
          <span className="truncate">{m?.nickname ?? "Former friend"} suggested</span>
        </span>
        <StatusBadge status={a.status} />
      </div>
      <button
        className={cn("mt-1.5 block w-full text-left font-pixel text-lg leading-snug text-ink hover:text-olive-deep [overflow-wrap:anywhere]", a.status === "Cancelled" && "line-through")}
        onClick={() => onOpen(a)}
      >
        {a.title}
      </button>
      <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{a.description || "A little idea, waiting to become a memory."}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-ink">
        {a.category && <span className="rounded-md bg-accent px-1.5 py-0.5">{a.category}</span>}
        <span className="inline-flex items-center gap-1">
          <CalendarDays size={13} />
          {whenLabel(a)}
        </span>
        {a.location && (
          <span className="inline-flex min-w-0 items-center gap-1">
            <MapPin size={13} className="shrink-0" />
            <span className="truncate">{a.location}</span>
          </span>
        )}
      </div>
      {a.links.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2 text-xs">
          {a.links.map((link, i) => (
            <a key={link} href={link} target="_blank" rel="noopener noreferrer" className="link-btn inline-flex items-center gap-1">
              Inspiration {a.links.length > 1 ? i + 1 : ""}
              <ExternalLink size={12} />
            </a>
          ))}
        </div>
      )}
    </article>
  );
}

export function ActivityForm({
  initial,
  canEdit = true,
  onSave,
  onDelete,
}: {
  initial?: Activity;
  /** False for members who are neither the author nor the owner: they may only plan. */
  canEdit?: boolean;
  onSave: (values: ActivityValues, requestKey: string) => Promise<void>;
  onDelete?: () => Promise<void>;
}) {
  const [value, setValue] = useState<ActivityInput>({
    title: initial?.title ?? "",
    description: initial?.description ?? "",
    category: initial?.category ?? "",
    location: initial?.location ?? "",
    preferred_month: initial?.preferred_month ?? null,
    scheduled_date: initial?.scheduled_date ?? null,
    scheduled_time: initial?.scheduled_time ?? null,
    notes: initial?.notes ?? "",
    links: initial?.links ?? [],
  });
  const [status, setStatus] = useState<ActivityStatus>(initial?.status ?? "Suggested");
  const [linkText, setLinkText] = useState(initial?.links.join("\n") ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [key, setKey] = useState(newRequestKey);
  const patch = (k: keyof ActivityInput, v: string | null) => setValue((s) => ({ ...s, [k]: v }));

  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const checked = checkActivity({ ...value, links: linkText.split("\n").map((s) => s.trim()).filter(Boolean) });
      await onSave(initial ? { ...checked, status } : checked, key);
      if (!initial) {
        setKey(newRequestKey());
        setValue({ title: "", description: "", category: "", location: "", preferred_month: null, scheduled_date: null, scheduled_time: null, notes: "", links: [] });
        setLinkText("");
      }
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      {!canEdit && (
        <p className="rounded-lg border-2 border-olive/40 bg-accent px-3 py-2 text-sm font-semibold text-ink">
          You can help choose a day and update the status. The original post belongs to its contributor.
        </p>
      )}
      <fieldset disabled={!canEdit} className="space-y-4">
        <FieldLabel label="A little idea">
          <input className="field" value={value.title} onChange={(e) => patch("title", e.target.value)} maxLength={100} placeholder="What should we do together?" required />
        </FieldLabel>
        <FieldLabel label="The details" hint="optional">
          <textarea className="field" rows={3} value={value.description} onChange={(e) => patch("description", e.target.value)} maxLength={3000} placeholder="Paint a little picture of the plan…" />
        </FieldLabel>
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldLabel label="Category">
            <select className="field" value={value.category} onChange={(e) => patch("category", e.target.value)}>
              <option value="">A little of anything</option>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel label="Location">
            <input className="field" value={value.location} onChange={(e) => patch("location", e.target.value)} maxLength={200} placeholder="Somewhere lovely" />
          </FieldLabel>
        </div>
      </fieldset>
      <Divider>make a little room for it</Divider>
      {initial && (
        <FieldLabel label="Status">
          <select className="field" value={status} onChange={(e) => setStatus(e.target.value as ActivityStatus)}>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </FieldLabel>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <FieldLabel label="Preferred month">
          <input className="field" type="month" min="1900-01" max="2200-12" value={value.preferred_month ?? ""} onChange={(e) => patch("preferred_month", e.target.value || null)} />
        </FieldLabel>
        <FieldLabel label="Pick a date">
          <input
            className="field"
            type="date"
            min="1900-01-01"
            max="2200-12-31"
            value={value.scheduled_date ?? ""}
            onChange={(e) => setValue((s) => ({ ...s, scheduled_date: e.target.value || null, scheduled_time: e.target.value ? s.scheduled_time : null }))}
          />
        </FieldLabel>
        <FieldLabel label="Time">
          <input className="field" type="time" value={value.scheduled_time ?? ""} disabled={!value.scheduled_date} onChange={(e) => patch("scheduled_time", e.target.value || null)} />
        </FieldLabel>
      </div>
      <p className="text-xs text-muted-foreground">No date yet? Leave it open. A preferred month keeps it on that month’s list.</p>
      <fieldset disabled={!canEdit} className="space-y-4">
        <FieldLabel label="Inspiration links" hint="up to 5, one per line">
          <textarea className="field" rows={2} value={linkText} onChange={(e) => setLinkText(e.target.value)} maxLength={10240} placeholder="https://…" />
        </FieldLabel>
        <FieldLabel label="Notes" hint="optional">
          <textarea className="field" rows={2} value={value.notes} onChange={(e) => patch("notes", e.target.value)} maxLength={3000} placeholder="Anything else to remember?" />
        </FieldLabel>
      </fieldset>
      <ErrorLine message={error} />
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? "Saving your moment…" : initial ? "Save changes" : "Add to our Meowdo"}
        </button>
        {onDelete &&
          (deleting ? (
            <span className="flex flex-wrap items-center gap-2 text-sm font-semibold">
              Delete this idea?
              <button
                type="button"
                className="link-btn text-destructive"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await onDelete();
                  } catch (err) {
                    setError(message(err));
                    setBusy(false);
                  }
                }}
              >
                Yes, delete
              </button>
              <button className="link-btn" type="button" onClick={() => setDeleting(false)}>
                Keep it
              </button>
            </span>
          ) : (
            <button type="button" className="link-btn text-destructive" disabled={busy} onClick={() => setDeleting(true)}>
              Delete activity
            </button>
          ))}
      </div>
    </form>
  );
}

export function ActivityDetail({
  activity: a,
  members,
  canEdit,
  onSave,
  onDelete,
}: {
  activity: Activity;
  members: Member[];
  canEdit: boolean;
  onSave: (values: ActivityValues, requestKey: string) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const m = members.find((x) => x.id === a.author_id);
  if (editing) return <ActivityForm initial={a} canEdit={canEdit} onSave={onSave} {...(canEdit ? { onDelete } : {})} />;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {m && <PixelCat type={m.cat} size={40} />}
        <span>
          Dreamed up by <strong>{m?.nickname ?? "Former friend"}</strong>
        </span>
        <StatusBadge status={a.status} />
      </div>
      {a.description && <p className="whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">{a.description}</p>}
      <dl className="grid gap-3 rounded-xl border-2 border-border bg-cream p-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="eyebrow">when</dt>
          <dd className="font-semibold">{whenLabel(a, true)}</dd>
        </div>
        {a.location && (
          <div>
            <dt className="eyebrow">where</dt>
            <dd className="font-semibold [overflow-wrap:anywhere]">{a.location}</dd>
          </div>
        )}
        {a.category && (
          <div>
            <dt className="eyebrow">category</dt>
            <dd className="font-semibold">{a.category}</dd>
          </div>
        )}
        {a.preferred_month && a.scheduled_date && (
          <div>
            <dt className="eyebrow">preferred month</dt>
            <dd className="font-semibold">{monthLabel(a.preferred_month)}</dd>
          </div>
        )}
      </dl>
      {a.notes && (
        <div>
          <h4 className="eyebrow">a little note</h4>
          <p className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{a.notes}</p>
        </div>
      )}
      {a.links.length > 0 && (
        <div>
          <h4 className="eyebrow">a little inspiration</h4>
          <div className="flex flex-wrap gap-3">
            {a.links.map((l, i) => (
              <a key={l} href={l} target="_blank" rel="noopener noreferrer" className="link-btn inline-flex items-center gap-1 text-sm">
                <LinkIcon size={14} />
                Inspiration {i + 1}
                <ExternalLink size={13} />
              </a>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-primary" onClick={() => setEditing(true)}>
          {canEdit ? "Edit this little plan" : "Help plan this activity"}
        </button>
        <span className="text-xs text-muted-foreground">
          Added {new Date(a.created_at).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" })}
        </span>
      </div>
    </div>
  );
}
