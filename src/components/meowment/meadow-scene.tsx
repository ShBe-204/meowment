import type { CSSProperties } from "react";

import wide from "@/assets/meadow-wide.webp.asset.json";
import tall from "@/assets/meadow-tall.webp.asset.json";

/*
 * Layer 1 of the meadow: artwork plus ambient motion only. It never takes clicks.
 * The stage keeps the artwork's aspect ratio and covers the viewport, so overlay
 * positions given in % stay glued to the painting (the pond, the sky).
 */
const BUTTERFLIES = [
  { left: "18%", top: "58%", delay: "0s", color: "var(--blush)", dur: "13s" },
  { left: "62%", top: "50%", delay: "-4s", color: "var(--sun)", dur: "16s" },
  { left: "80%", top: "70%", delay: "-9s", color: "var(--paper)", dur: "19s" },
];
const MOTES = Array.from({ length: 12 }, (_, i) => ({
  left: `${(i * 83) % 100}%`,
  top: `${45 + ((i * 37) % 50)}%`,
  delay: `${-(i * 1.3)}s`,
  dur: `${8 + (i % 5)}s`,
}));
const TUFTS = Array.from({ length: 16 }, (_, i) => ({
  left: `${(i * 6.4 + (i % 3) * 1.7) % 100}%`,
  bottom: `${(i % 4) * 2.2}%`,
  delay: `${-(i * 0.45)}s`,
  flower: i % 3 === 0 ? "var(--blush)" : i % 3 === 1 ? "var(--paper)" : "var(--sun)",
}));

function Cloud({ top, scale, dur, delay }: { top: string; scale: number; dur: string; delay: string }) {
  return (
    <svg
      className="absolute left-0"
      style={{ top, animation: `meow-drift ${dur} linear infinite`, animationDelay: delay }}
      width={96 * scale}
      height={40 * scale}
      viewBox="0 0 24 10"
      shapeRendering="crispEdges"
    >
      <g fill="#fffdf6" opacity="0.92">
        <rect x="6" y="1" width="8" height="2" />
        <rect x="3" y="3" width="16" height="2" />
        <rect x="1" y="5" width="22" height="3" />
        <rect x="14" y="2" width="5" height="1" />
      </g>
      <rect x="1" y="8" width="22" height="1" fill="#e9dfc8" opacity="0.7" />
    </svg>
  );
}

function Ripples({ style }: { style: CSSProperties }) {
  return (
    <div className="meow-motion-only absolute" style={style}>
      {[0, 1.4, 2.8].map((d) => (
        <span
          key={d}
          className="absolute -left-5 -top-2 block h-4 w-10 rounded-[50%] border-2 border-white/70"
          style={{ animation: "meow-ripple 4.2s ease-out infinite", animationDelay: `${d}s` }}
        />
      ))}
    </div>
  );
}

export function MeadowScene({ dim = false }: { dim?: boolean }) {
  return (
    <div className="meow-ambient pointer-events-none fixed inset-0 overflow-hidden bg-meadow" aria-hidden="true">
      {/* Landscape stage */}
      <div className="absolute left-1/2 top-1/2 hidden h-[max(100dvh,56.25vw)] w-[max(100vw,177.78dvh)] -translate-x-1/2 -translate-y-1/2 landscape:block">
        <img src={wide.url} alt="" className="pixelated h-full w-full object-cover" fetchPriority="high" />
        <Ripples style={{ left: "24%", top: "33%" }} />
        <Ripples style={{ left: "33%", top: "36%" }} />
      </div>
      {/* Portrait stage */}
      <div className="absolute left-1/2 top-1/2 hidden h-[max(100dvh,177.78vw)] w-[max(100vw,56.25dvh)] -translate-x-1/2 -translate-y-1/2 portrait:block">
        <img src={tall.url} alt="" className="pixelated h-full w-full object-cover" fetchPriority="high" />
        <Ripples style={{ left: "28%", top: "30%" }} />
        <Ripples style={{ left: "40%", top: "33%" }} />
      </div>

      <div className="meow-motion-only absolute inset-x-0 top-0 h-[22%]">
        <Cloud top="12%" scale={1.2} dur="95s" delay="-20s" />
        <Cloud top="38%" scale={0.8} dur="130s" delay="-80s" />
        <Cloud top="4%" scale={0.6} dur="160s" delay="-120s" />
      </div>

      {BUTTERFLIES.map((b, i) => (
        <div
          key={i}
          className="meow-motion-only absolute"
          style={{ left: b.left, top: b.top, animation: `meow-flutter ${b.dur} ease-in-out infinite`, animationDelay: b.delay }}
        >
          <svg width="18" height="14" viewBox="0 0 9 7" shapeRendering="crispEdges" style={{ animation: "meow-wing 0.5s steps(2) infinite" }}>
            <g fill={b.color}>
              <rect x="0" y="0" width="3" height="3" />
              <rect x="6" y="0" width="3" height="3" />
              <rect x="1" y="3" width="2" height="3" />
              <rect x="6" y="3" width="2" height="3" />
            </g>
            <rect x="4" y="1" width="1" height="5" fill="#5b4638" />
          </svg>
        </div>
      ))}

      {MOTES.map((m, i) => (
        <span
          key={i}
          className="meow-motion-only absolute block h-1 w-1 bg-white/80"
          style={{ left: m.left, top: m.top, animation: `meow-float ${m.dur} linear infinite`, animationDelay: m.delay }}
        />
      ))}

      {/* Foreground grass and flowers that sway */}
      <div className="absolute inset-x-0 bottom-0 h-[12%]">
        {TUFTS.map((t, i) => (
          <svg
            key={i}
            className="absolute origin-bottom"
            style={{ left: t.left, bottom: t.bottom, animation: "meow-sway 3.6s ease-in-out infinite", animationDelay: t.delay }}
            width="33"
            height="30"
            viewBox="0 0 11 10"
            shapeRendering="crispEdges"
          >
            <g fill="#6f8a47">
              <rect x="1" y="5" width="1" height="5" />
              <rect x="3" y="3" width="1" height="7" />
              <rect x="5" y="2" width="1" height="8" />
              <rect x="7" y="4" width="1" height="6" />
              <rect x="9" y="6" width="1" height="4" />
            </g>
            <g fill="#8fa862">
              <rect x="2" y="6" width="1" height="4" />
              <rect x="6" y="5" width="1" height="5" />
            </g>
            {i % 2 === 0 && (
              <>
                <rect x="4" y="0" width="3" height="3" fill={t.flower} />
                <rect x="5" y="1" width="1" height="1" fill="#e2a23f" />
              </>
            )}
          </svg>
        ))}
      </div>

      {dim && <div className="absolute inset-0 bg-cream/35" />}
    </div>
  );
}
