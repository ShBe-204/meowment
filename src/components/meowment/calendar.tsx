import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

import { dateLabel, todayKey } from "@/lib/meowment/format";
import type { Activity, Member } from "@/lib/meowment/types";
import { cn } from "@/lib/utils";
import { PixelCat } from "./pixel-cat";
import { StatusBadge } from "./ui";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** A cozy monthly planner. Every entry comes straight from the Meowdo activities. */
export function Calendar({ activities, members, onOpen, onPost }: { activities: Activity[]; members: Member[]; onOpen: (a: Activity) => void; onPost: () => void }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selected, setSelected] = useState<string | null>(null);
  const key = `${year}-${String(month + 1).padStart(2, "0")}`;
  const first = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const total = Math.ceil((first + days) / 7) * 7;
  const today = todayKey(now);
  const selectedActivities = activities.filter((a) => a.scheduled_date === selected);
  const someday = activities.filter((a) => !a.scheduled_date && a.preferred_month === key);

  function change(delta: number) {
    const d = new Date(year, month + delta, 1);
    if (d.getFullYear() < 1900 || d.getFullYear() > 2200) return;
    setYear(d.getFullYear());
    setMonth(d.getMonth());
    setSelected(null);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor="calendar-month">
              Calendar month
            </label>
            <select
              id="calendar-month"
              className="field w-auto font-pixel text-lg"
              value={month}
              onChange={(e) => {
                setMonth(Number(e.target.value));
                setSelected(null);
              }}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option value={i} key={i}>
                  {new Date(2026, i, 1).toLocaleDateString("en", { month: "long" })}
                </option>
              ))}
            </select>
            <label className="sr-only" htmlFor="calendar-year">
              Calendar year
            </label>
            <input
              id="calendar-year"
              className="field w-24 font-pixel text-lg"
              type="number"
              min={1900}
              max={2200}
              value={year}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (n >= 1900 && n <= 2200) {
                  setYear(n);
                  setSelected(null);
                }
              }}
            />
          </div>
          <div className="flex items-center gap-1.5">
            <button className="btn btn-cream p-1.5" aria-label="Previous month" onClick={() => change(-1)}>
              <ChevronLeft size={18} />
            </button>
            <button
              className="btn btn-cream px-2.5 py-1.5 text-sm"
              onClick={() => {
                setYear(now.getFullYear());
                setMonth(now.getMonth());
                setSelected(today);
              }}
            >
              Today
            </button>
            <button className="btn btn-cream p-1.5" aria-label="Next month" onClick={() => change(1)}>
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center font-pixel text-xs text-muted-foreground sm:text-sm">
          {WEEKDAYS.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {Array.from({ length: total }, (_, i) => {
            const day = i - first + 1;
            if (day < 1 || day > days) return <div key={i} className="min-h-14 rounded-lg bg-muted/40 sm:min-h-20" />;
            const date = `${key}-${String(day).padStart(2, "0")}`;
            const entries = activities.filter((a) => a.scheduled_date === date);
            return (
              <button
                key={i}
                onClick={() => setSelected(date)}
                aria-label={`${dateLabel(date, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}, ${entries.length} ${entries.length === 1 ? "activity" : "activities"}`}
                aria-pressed={selected === date}
                className={cn(
                  "flex min-h-14 min-w-0 flex-col items-stretch rounded-lg border-2 bg-paper p-1 text-left transition hover:border-earth sm:min-h-20",
                  selected === date ? "border-olive bg-accent" : "border-border",
                  date === today && "shadow-[inset_0_0_0_2px_var(--blush)]",
                )}
              >
                <span className={cn("font-pixel text-sm leading-none", date === today && "text-olive-deep")}>{day}</span>
                <span className="mt-0.5 flex min-w-0 flex-col gap-0.5">
                  {entries.slice(0, 2).map((a) => {
                    const m = members.find((x) => x.id === a.author_id);
                    return (
                      <span
                        key={a.id}
                        className={cn(
                          "flex min-w-0 items-center gap-0.5 rounded-sm text-[10px] font-bold leading-tight sm:bg-cream sm:px-0.5",
                          a.status === "Completed" && "text-olive-deep",
                          a.status === "Cancelled" && "text-muted-foreground line-through opacity-70",
                        )}
                      >
                        {m ? <PixelCat type={m.cat} size={20} className="shrink-0" /> : <span className="h-3 w-3 shrink-0 rounded-sm bg-earth" />}
                        <span className="hidden truncate sm:inline">{a.title}</span>
                      </span>
                    );
                  })}
                  {entries.length > 2 && <span className="text-[10px] font-bold text-muted-foreground">+{entries.length - 2}</span>}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Little cat stickers show who dreamed up each plan. Tap a day to see everything.</p>
      </div>
      <aside className="rounded-xl border-2 border-border bg-cream p-3">
        <p className="eyebrow">a page from our planner</p>
        <h3 className="text-xl text-ink">{selected ? dateLabel(selected, { weekday: "long", month: "long", day: "numeric" }) : "Pick a little day"}</h3>
        <div className="mt-2 space-y-2">
          {!selected ? (
            <p className="text-sm text-muted-foreground">There’s something lovely about having a plan to look forward to.</p>
          ) : selectedActivities.length ? (
            selectedActivities.map((a) => <AgendaItem key={a.id} activity={a} members={members} onOpen={onOpen} showTime />)
          ) : (
            <>
              <p className="text-sm text-muted-foreground">A blank page, full of possibilities.</p>
              <button className="btn btn-blush text-sm" onClick={onPost}>
                Suggest something
              </button>
            </>
          )}
        </div>
        <div className="my-3 h-0.5 bg-border" />
        <h4 className="font-pixel text-base text-ink">Someday this month</h4>
        <p className="text-xs text-muted-foreground">A month in mind, a day still to find.</p>
        <div className="mt-2 space-y-2">
          {someday.length ? (
            someday.map((a) => <AgendaItem key={a.id} activity={a} members={members} onOpen={onOpen} />)
          ) : (
            <p className="text-xs text-muted-foreground">No unscheduled ideas for this month yet.</p>
          )}
        </div>
      </aside>
    </div>
  );
}

function AgendaItem({ activity: a, members, onOpen, showTime = false }: { activity: Activity; members: Member[]; onOpen: (a: Activity) => void; showTime?: boolean }) {
  const m = members.find((x) => x.id === a.author_id);
  return (
    <button onClick={() => onOpen(a)} className="grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-2 rounded-lg border-2 border-border bg-paper p-2 text-left hover:border-earth">
      {m ? <PixelCat type={m.cat} size={30} /> : <span className="h-6 w-6 rounded bg-earth" />}
      <span className="min-w-0">
        <strong className={cn("block truncate text-sm", a.status === "Cancelled" && "line-through")}>{a.title}</strong>
        <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          {showTime && <span>{a.scheduled_time ?? "Any time"}</span>}
          <StatusBadge status={a.status} />
        </span>
      </span>
    </button>
  );
}
