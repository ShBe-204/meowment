import type { CSSProperties } from "react";

import type { CatType } from "@/lib/meowment/types";

/*
 * Original Meowment cat sprites, drawn on a 24x18 pixel grid.
 * . empty   o outline   f fur   l light fur   m points (ears, paws, tail tip)
 * k face mask   s stripes   a / b patches   i inner ear   w eye shine   e eye   n nose
 */
const HEAD = [
  "..oo......oo..",
  ".omio....oimo.",
  ".omiooooooimo.",
  ".offsfssfsffo.",
  "offffffffffffo",
  "ofwefkkkkfwefo",
  "ofeeklnnlkeefo",
  "oaffkllllkfbbo",
];
const TAIL_UP = ["", "", ".......oo.", "......ommo", "......offo", "......ofo.", ".....ofo..", ".....ofo.."];
const TAIL_LOW = ["", "", "", "", ".......oo.", "......ommo", "......offo", ".....offo."];
const BODY = [
  ".oaafkllkfbboooooooffo..",
  "..oooooooooofffsfsfffo..",
  "..olllffffffsfsffffffo..",
  "..ollllfffffffffffbbbo..",
  "..ollllffffffffffbbbbo..",
  "..offllfffffffffffbbfo..",
  "..offoffoooooooffoffo...",
];
const LEGS_STAND = ["..ommommo.....ommommo...", "...oo.oo.......oo.oo...."];
const LEGS_STEP_A = ["..ommooo......ommooo....", "...oo..........oo......."];
const LEGS_STEP_B = ["..oooommo.....oooommo...", "......oo..........oo...."];

const withTail = (tail: string[]) => HEAD.map((row, i) => row + (tail[i] ?? ""));

const SIT = [
  ...HEAD,
  ".oaafkllkfbbo...........",
  "..oooooooooo............",
  "..offlllllffo...........",
  ".offfllllllfffo.........",
  ".offflllllllffo..oo.....",
  ".offfflllllfffo.ommo....",
  ".offoffllffoffooffo.....",
  ".ommommoommommoffo......",
  "..oo.oo..oo.oooooo......",
];
const SLEEP = [
  "",
  "",
  "",
  "",
  "",
  "",
  "",
  "..oo...oo...............",
  ".omioooimoooooooooo.....",
  ".offffffffsfsfsfsffo....",
  "offfffffffffffffffffo...",
  "ofoofkkfooffffffffbbfo..",
  "offfklnnlkffffffffbbbfo.",
  ".offfkllkffflllffffmmmo.",
  "..offfffffffffllfffffo..",
  "...oooooooooooooooooo...",
];

const FRAMES = {
  idleA: [...withTail(TAIL_UP), ...BODY, ...LEGS_STAND],
  idleB: [...withTail(TAIL_LOW), ...BODY, ...LEGS_STAND],
  walkA: [...withTail(TAIL_UP), ...BODY, ...LEGS_STEP_A],
  walkB: [...withTail(TAIL_LOW), ...BODY, ...LEGS_STEP_B],
  sit: SIT,
  sleep: SLEEP,
} as const;

const HAT = [
  ".....oooooooo.....",
  "....ohhhhhhhho....",
  "....ohhhhhhhho....",
  "....orrrrrrrro....",
  ".oooohhhhhhhhoooo.",
  "ohhhhhhhhhhhhhhhho",
  ".oooooooooooooooo.",
];

type Palette = Record<string, string>;
const base = (p: Palette): Palette => ({
  l: p["f"]!,
  m: p["f"]!,
  k: p["f"]!,
  s: p["f"]!,
  a: p["f"]!,
  b: p["f"]!,
  i: "#f0b3b3",
  n: "#e58f96",
  w: "#ffffff",
  h: "#b9895a",
  r: "#8d4a3b",
  ...p,
});
const PALETTES: Record<CatType, Palette> = {
  white: base({ f: "#fffaf0", l: "#ffffff", o: "#7d6c5a", e: "#5f9a8b" }),
  orange: base({ f: "#eda55c", l: "#fff0d6", k: "#fff0d6", s: "#c9773a", o: "#8a5633", e: "#4f6b3c" }),
  black: base({ f: "#4b484f", l: "#625e66", o: "#2a282c", e: "#edc95c", i: "#8a6a72", n: "#a37b84" }),
  gray: base({ f: "#aab0b3", l: "#e3e6e3", k: "#e3e6e3", s: "#848c90", o: "#565d61", e: "#5c917e" }),
  calico: base({ f: "#fff4e2", l: "#ffffff", a: "#e39a50", b: "#5b5452", s: "#e39a50", o: "#77665b", e: "#6a8a60" }),
  siamese: base({ f: "#f1e4ca", l: "#faf2e0", m: "#6c5449", k: "#7f6558", o: "#5c483e", e: "#62a9c6", i: "#8f6d68" }),
};

interface Run {
  x: number;
  y: number;
  w: number;
  c: string;
}

function runs(rows: readonly string[], palette: Palette, ox = 0, oy = 0): Run[] {
  const out: Run[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x]!;
      let end = x + 1;
      while (end < row.length && row[end] === ch) end++;
      const color = palette[ch];
      if (color) out.push({ x: x + ox, y: y + oy, w: end - x, c: color });
      x = end;
    }
  });
  return out;
}

/** Eyelids: fur over the top eye row and a lash line over the bottom one. */
function blinkRuns(rows: readonly string[], palette: Palette): Run[] {
  const out: Run[] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch !== "w" && ch !== "e") continue;
      const below = rows[y + 1]?.[x];
      const lower = below !== "w" && below !== "e";
      out.push({ x, y, w: 1, c: lower ? palette["o"]! : palette["f"]! });
    }
  });
  return out;
}

function Frame({ rows, palette, className }: { rows: readonly string[]; palette: Palette; className?: string }) {
  return (
    <g className={className}>
      {runs(rows, palette).map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />
      ))}
    </g>
  );
}

export type CatPose = "idle" | "walk" | "sit" | "sleep";

export function PixelCat({
  type = "orange",
  size = 64,
  pose = "idle",
  animate = false,
  cowboy = false,
  flip = false,
  className,
}: {
  type?: CatType;
  size?: number;
  pose?: CatPose;
  animate?: boolean;
  cowboy?: boolean;
  flip?: boolean;
  className?: string;
}) {
  const palette = PALETTES[type] ?? PALETTES.orange;
  const [a, b] =
    pose === "walk"
      ? [FRAMES.walkA, FRAMES.walkB]
      : pose === "sit"
        ? [FRAMES.sit, null]
        : pose === "sleep"
          ? [FRAMES.sleep, null]
          : [FRAMES.idleA, FRAMES.idleB];
  const twoFrames = animate && b !== null;
  const top = cowboy ? -4 : 0;
  const left = cowboy ? -2 : 0;
  const width = 24 - left;
  const height = 18 - top;
  const style = { "--cat-speed": pose === "walk" ? "360ms" : "1400ms" } as CSSProperties;
  return (
    <svg
      width={(size * width) / 24}
      height={(size * height) / 24}
      viewBox={`${left} ${top} ${width} ${height}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
      style={{ ...style, transform: flip ? "scaleX(-1)" : undefined, display: "block" }}
    >
      <ellipse cx="11.5" cy="17" rx="9.5" ry="1" fill="#3f4f2c" opacity="0.22" />
      <Frame rows={a} palette={palette} {...(twoFrames ? { className: "cat-frame-a" } : {})} />
      {twoFrames && b && <Frame rows={b} palette={palette} className="cat-frame-b" />}
      {animate && pose !== "sleep" && (
        <g className="cat-blink">
          {blinkRuns(a, palette).map((r, i) => (
            <rect key={i} x={r.x} y={r.y} width={1} height={1} fill={r.c} />
          ))}
        </g>
      )}
      {cowboy &&
        runs(HAT, palette, -2, -4).map((r, i) => (
          <rect key={`h${i}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />
        ))}
    </svg>
  );
}
