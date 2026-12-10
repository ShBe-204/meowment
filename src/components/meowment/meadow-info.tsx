import type { LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export type GreetingPhase = "show" | "fading" | "gone";

/** The meadow greeting shows once per space visit, then gets out of the way. */
export function useGreeting(spaceId: string) {
  const [phase, setPhase] = useState<GreetingPhase>("show");
  useEffect(() => {
    setPhase("show");
    const fade = setTimeout(() => setPhase((p) => (p === "show" ? "fading" : p)), 5000);
    const hide = setTimeout(() => setPhase("gone"), 5600);
    return () => {
      clearTimeout(fade);
      clearTimeout(hide);
    };
  }, [spaceId]);
  return { phase, dismiss: () => setPhase("gone") };
}

export type InfoCard = {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  eyebrow: string;
  title: string;
  note: string;
  onSelect: () => void;
};

/** Round buttons that unfold their card toward the meadow; only one is open at a time. */
export function MeadowInfo({ cards }: { cards: InfoCard[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const pointer = useRef("");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <div
      ref={root}
      className="pointer-events-auto relative z-10 ml-auto flex shrink-0 flex-col gap-2"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(null);
      }}
    >
      {cards.map((c) => {
        const isOpen = open === c.id;
        return (
          <div
            key={c.id}
            className="relative"
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") setOpen(c.id);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") setOpen((o) => (o === c.id ? null : o));
            }}
          >
            <button
              type="button"
              className="btn btn-cream relative size-11 rounded-full p-0"
              aria-label={c.label}
              aria-expanded={isOpen}
              aria-controls={`meadow-info-${c.id}`}
              onPointerDown={(e) => {
                pointer.current = e.pointerType;
              }}
              onClick={(e) => {
                // A mouse already opened the card by hovering; taps and keys toggle it.
                const mouse = e.detail > 0 && pointer.current === "mouse";
                setOpen((o) => (mouse || o !== c.id ? c.id : null));
              }}
            >
              <c.icon size={20} strokeWidth={1.9} />
              {!!c.badge && (
                <span className="absolute -right-1 -top-1 rounded-full border border-bark bg-blush px-1 font-pixel text-[10px] leading-4 text-ink" aria-hidden>
                  {c.badge}
                </span>
              )}
            </button>
            <div
              id={`meadow-info-${c.id}`}
              className={cn(
                "absolute right-full top-0 w-64 max-w-[calc(100vw-4.5rem)] origin-right pr-2 transition-[opacity,transform,visibility] duration-200 ease-out motion-reduce:transition-none",
                isOpen ? "visible scale-100 opacity-100" : "invisible scale-95 opacity-0",
              )}
            >
              <button
                type="button"
                className="paper-plain block w-full px-3 py-2 text-left transition hover:-translate-y-0.5"
                onClick={() => {
                  setOpen(null);
                  c.onSelect();
                }}
              >
                <span className="eyebrow block">{c.eyebrow}</span>
                <span className="line-clamp-2 block font-pixel text-base leading-tight text-ink">{c.title}</span>
                <span className="block text-xs text-muted-foreground">{c.note}</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
