import { useEffect, useRef, useState } from "react";

import type { Member } from "@/lib/meowment/types";
import { PixelCat, type CatPose } from "./pixel-cat";
import { PixelHeart } from "./ui";

/*
 * Layer 2 of the meadow: one cat per real member of this space, nothing else.
 * Cats show membership, not presence; their wandering is decoration that runs
 * only in this browser and is never synchronised.
 */
interface CatState {
  x: number;
  y: number;
  pose: CatPose;
  flip: boolean;
  /** Seconds the current move takes; 0 when standing still. */
  travel: number;
  until: number;
}

const ZONE = { x0: 7, x1: 90, y0: 52, y1: 80 };

/** Stable starting spots, so the server and the browser draw the same first frame. */
function homeSpot(index: number, count: number, maxCols = 6): { x: number; y: number } {
  const cols = Math.min(Math.max(count, 1), maxCols);
  const col = index % cols;
  const row = Math.floor(index / cols);
  const x = ZONE.x0 + ((col + 0.5) / cols) * (ZONE.x1 - ZONE.x0) + (row % 2 ? 5 : 0);
  const y = ZONE.y0 + 6 + ((row * 9 + (col % 2) * 7) % (ZONE.y1 - ZONE.y0 - 6));
  return { x: Math.min(x, ZONE.x1), y };
}

export function MeadowCats({ members, onOpen, interactive = true }: { members: Member[]; onOpen: (m: Member) => void; interactive?: boolean }) {
  const [states, setStates] = useState<Record<string, CatState>>({});
  const [small, setSmall] = useState(false);
  const ids = members.map((m) => m.id).join(",");
  const idsRef = useRef(ids);
  idsRef.current = ids;

  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 640px)");
    const sync = () => setSmall(narrow.matches);
    sync();
    narrow.addEventListener("change", sync);
    return () => narrow.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tick = () => {
      const now = Date.now();
      setStates((prev) => {
        const list = idsRef.current ? idsRef.current.split(",") : [];
        let changed = false;
        const next: Record<string, CatState> = {};
        list.forEach((id, i) => {
          const current = prev[id] ?? { ...homeSpot(i, list.length), pose: "idle" as CatPose, flip: false, travel: 0, until: now + 1500 + i * 900 };
          if (current.until > now) {
            next[id] = current;
            if (!prev[id]) changed = true;
            return;
          }
          changed = true;
          if (current.pose === "walk") {
            next[id] = { ...current, pose: "idle", travel: 0, until: now + 2000 + Math.random() * 4000 };
            return;
          }
          const roll = Math.random();
          if (roll < 0.5) {
            const x = ZONE.x0 + Math.random() * (ZONE.x1 - ZONE.x0);
            const y = ZONE.y0 + Math.random() * (ZONE.y1 - ZONE.y0);
            const travel = Math.max(2, Math.hypot(x - current.x, (y - current.y) * 0.6) / 5);
            next[id] = { x, y, pose: "walk", flip: x > current.x, travel, until: now + travel * 1000 };
          } else if (roll < 0.72) {
            next[id] = { ...current, pose: "sit", travel: 0, until: now + 5000 + Math.random() * 6000 };
          } else if (roll < 0.84) {
            next[id] = { ...current, pose: "sleep", travel: 0, until: now + 9000 + Math.random() * 9000 };
          } else {
            next[id] = { ...current, pose: "idle", travel: 0, until: now + 3000 + Math.random() * 4000 };
          }
        });
        return changed || Object.keys(prev).length !== list.length ? next : prev;
      });
    };
    const timer = window.setInterval(tick, 700);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden" aria-label="Members of this meadow" role="group">
      {members.map((m, i) => {
        const s = states[m.id] ?? { ...homeSpot(i, members.length, small ? 3 : 6), pose: "idle" as CatPose, flip: false, travel: 0, until: 0 };
        return (
          <button
            key={m.id}
            type="button"
            tabIndex={interactive ? 0 : -1}
            onClick={() => onOpen(m)}
            aria-label={`View ${m.nickname}’s profile`}
            className="group pointer-events-auto absolute flex -translate-x-1/2 -translate-y-full flex-col items-center outline-hidden"
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              zIndex: Math.round(s.y),
              transition: s.travel ? `left ${s.travel}s linear, top ${s.travel}s linear` : undefined,
            }}
          >
            {m.unread > 0 && !m.is_self && (
              <span className="meow-bob mb-1 rounded-lg border-2 border-bark bg-paper px-1.5 py-0.5 font-pixel text-xs text-ink shadow-[0_2px_0_0_var(--bark)]">
                {m.unread === 1 ? "new idea!" : `${m.unread} new ideas!`}
              </span>
            )}
            {s.pose === "sleep" && (
              <span className="absolute -top-3 right-0 font-pixel text-sm text-paper" style={{ animation: "meow-zzz 2.4s ease-out infinite" }} aria-hidden="true">
                z
              </span>
            )}
            <PixelCat type={m.cat} size={small ? 60 : 84} pose={s.pose} flip={s.flip} animate className="transition-transform group-hover:-translate-y-1 group-focus-visible:-translate-y-1" />
            <span className="-mt-1 flex max-w-32 items-center gap-1 rounded-md border-2 border-bark/70 bg-paper/95 px-1.5 py-0.5 font-pixel text-xs text-ink group-focus-visible:border-olive group-focus-visible:ring-2 group-focus-visible:ring-olive">
              <PixelHeart color={m.heart} size={10} />
              <span className="truncate">{m.nickname}</span>
              {m.is_self && <span className="rounded-sm bg-meadow px-1 text-[10px]">you</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
