import * as Dialog from "@radix-ui/react-dialog";
import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import type { ReactNode } from "react";

import type { ActivityStatus, Heart } from "@/lib/meowment/types";
import { cn } from "@/lib/utils";

const HEART_ROWS = [".oo.oo.", "ooooooo", "ooooooo", ".ooooo.", "..ooo..", "...o..."];

export function PixelHeart({ color, size = 16, className }: { color: Heart; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={(size * 6) / 7}
      viewBox="0 0 7 6"
      shapeRendering="crispEdges"
      className={className}
      role="img"
      aria-label={`${color} heart`}
    >
      {HEART_ROWS.flatMap((row, y) =>
        [...row].map((ch, x) =>
          ch === "o" ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={`var(--heart-${color})`} /> : null,
        ),
      )}
      <rect x={1} y={1} width={1} height={1} fill="#ffffff" opacity={0.7} />
    </svg>
  );
}

export function PawMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 11 11" shapeRendering="crispEdges" aria-hidden="true">
      <g fill="var(--olive-deep)">
        <rect x="2" y="1" width="2" height="2" />
        <rect x="7" y="1" width="2" height="2" />
        <rect x="0" y="4" width="2" height="2" />
        <rect x="9" y="4" width="2" height="2" />
        <rect x="3" y="5" width="5" height="2" />
        <rect x="2" y="7" width="7" height="3" />
      </g>
    </svg>
  );
}

/** The stylized logo: lowercase, with letters that hop in one by one. */
export function Wordmark({ size = "md", animated = false }: { size?: "sm" | "md" | "xl"; animated?: boolean }) {
  const cls = size === "xl" ? "text-6xl sm:text-8xl" : size === "md" ? "text-2xl" : "text-xl";
  return (
    <span className={cn("inline-flex items-center gap-1.5 font-pixel font-bold text-olive-deep", cls)} aria-label="meowment">
      <span aria-hidden="true" className="inline-flex">
        {[..."meowment"].map((ch, i) => (
          <span
            key={i}
            className={animated ? "meow-letter" : undefined}
            style={animated ? { animationDelay: `${i * 70}ms` } : undefined}
          >
            {ch}
          </span>
        ))}
      </span>
    </span>
  );
}

export function HomeLink() {
  return (
    <Link to="/" className="inline-flex items-center gap-1.5" aria-label="Meowment home">
      <PawMark />
      <Wordmark size="sm" />
    </Link>
  );
}

const STATUS_STYLE: Record<ActivityStatus, string> = {
  Suggested: "bg-blush text-ink",
  Planned: "bg-meadow text-ink",
  Completed: "bg-olive text-primary-foreground",
  Cancelled: "bg-muted text-muted-foreground line-through",
};

export function StatusBadge({ status }: { status: ActivityStatus }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-md border border-bark/40 px-1.5 py-0.5 font-pixel text-xs",
        STATUS_STYLE[status],
      )}
    >
      {status}
    </span>
  );
}

export function ErrorLine({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg border-2 border-destructive/40 bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">
      {message}
    </p>
  );
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mx-auto max-w-sm py-8 text-center">
      <p className="font-pixel text-xl text-ink">{title}</p>
      {children && <p className="mt-1 text-sm text-muted-foreground">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function FieldLabel({ label, hint, help, children }: { label: string; hint?: string; help?: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-bold text-ink">
      <span className="mb-1 flex items-baseline justify-between gap-2">
        <span>{label}</span>
        {hint && <span className="text-xs font-semibold text-muted-foreground">{hint}</span>}
      </span>
      {help && <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">{help}</span>}
      {children}
    </label>
  );
}

export function Divider({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-1">
      <span className="h-0.5 flex-1 bg-border" />
      <span className="eyebrow">{children}</span>
      <span className="h-0.5 flex-1 bg-border" />
    </div>
  );
}

/** A scrapbook dialog that floats over the meadow. */
export function Sheet({
  title,
  eyebrow,
  wide = false,
  onClose,
  children,
}: {
  title: string;
  eyebrow?: string;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/40" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn(
            "paper meow-panel-in fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100vw-1rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain p-4 outline-hidden sm:p-6",
            wide ? "max-w-2xl" : "max-w-lg",
          )}
        >
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
            <div className="min-w-0">
              {eyebrow && <p className="eyebrow">{eyebrow}</p>}
              <Dialog.Title className="font-pixel text-2xl leading-tight text-ink [overflow-wrap:anywhere]">{title}</Dialog.Title>
            </div>
            <Dialog.Close className="btn btn-cream shrink-0 p-1.5" aria-label="Close">
              <X size={18} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
