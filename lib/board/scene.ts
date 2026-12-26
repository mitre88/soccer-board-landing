// What the board looks like, as a flat list of SVG elements with every value written out.
// The page draws this list with React and the PNG export writes it as text, so both show the same board.

import type { Point } from "./formations.ts";
import type { Ink, Stroke } from "./state.ts";
import { APRON, LENGTH, UNIT, WIDTH, place, toView, viewSize } from "./view.ts";
import type { Orientation } from "./view.ts";

export interface Node {
  tag: "rect" | "circle" | "ellipse" | "path" | "text";
  attrs: Record<string, string | number>;
  text?: string;
}

export interface Look {
  orientation: Orientation;
  /** Screen (or image) pixels per drawing unit: line weights are chosen in pixels. */
  scale: number;
  /** Diameter of a player token, in drawing units. */
  token: number;
}

export const COLORS = {
  turf: "#1B5E20",
  line: "#FFFFFF",
  shade: "#06140A",
  home: "#1565C0",
  away: "#C62828",
  keeper: "#F4F6F4",
  number: "#FFFFFF",
  ball: "#FFFFFF",
  ballInk: "#101412",
  focus: "#FFD54F",
} as const;

export const INK: Record<Ink, { color: string; name: string }> = {
  chalk: { color: "#F8F7F1", name: "White" },
  sun: { color: "#FFD54F", name: "Yellow" },
  sky: { color: "#64B5F6", name: "Blue" },
};

export const FONT = "system-ui, -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Helvetica Neue', Arial, sans-serif";

const clamp = (n: number, low: number, high: number): number => Math.min(high, Math.max(low, n));
const f = (n: number): number => Math.round(n * 100) / 100;

/** Token diameter in drawing units for a pitch drawn at `scale`: 8.5% of the short side, between 26 and 46 px. */
export function tokenSize(scale: number): number {
  const shortSide = (WIDTH + APRON * 2) * UNIT;
  return f(clamp(0.085 * shortSide * scale, 26, 46) / scale);
}

export function look(orientation: Orientation, scale: number, token = tokenSize(scale)): Look {
  return { orientation, scale, token };
}

// ---------------------------------------------------------------- pitch

type Metres = readonly [along: number, across: number];

function box(a: Metres, b: Metres, o: Orientation): { x: number; y: number; width: number; height: number } {
  const [x1, y1] = place(a[0], a[1], o);
  const [x2, y2] = place(b[0], b[1], o);
  return { x: f(Math.min(x1, x2)), y: f(Math.min(y1, y2)), width: f(Math.abs(x2 - x1)), height: f(Math.abs(y2 - y1)) };
}

function arc(centre: Metres, radius: number, from: number, to: number, o: Orientation): string {
  const steps = 18;
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const angle = from + ((to - from) * i) / steps;
    const [x, y] = place(centre[0] + radius * Math.cos(angle), centre[1] + radius * Math.sin(angle), o);
    d += `${i ? "L" : "M"}${f(x)} ${f(y)}`;
  }
  return d;
}

/** The pitch with the markings of an 11-a-side field (105 by 68 m), with nothing on it. */
export function pitchNodes({ orientation: o, scale }: Look, lightId: string): Node[] {
  const { width, height } = viewSize(o);
  const weight = f(clamp(0.12 * UNIT * scale, 1.4, 3) / scale);
  const line = { fill: "none", stroke: COLORS.line, strokeOpacity: 0.78, strokeWidth: weight };
  const nodes: Node[] = [{ tag: "rect", attrs: { x: 0, y: 0, width, height, fill: COLORS.turf } }];

  // Mowing bands, parallel to the goal lines.
  const bands = 14;
  for (let i = 1; i < bands; i += 2) {
    const from = (LENGTH / bands) * i;
    nodes.push({
      tag: "rect",
      attrs: { ...box([from, -APRON], [from + LENGTH / bands, WIDTH + APRON], o), fill: "#000000", fillOpacity: 0.07 },
    });
  }
  nodes.push({ tag: "rect", attrs: { x: 0, y: 0, width, height, fill: `url(#${lightId})` } });

  const mid = WIDTH / 2;
  const [cx, cy] = place(LENGTH / 2, mid, o);
  const [hx1, hy1] = place(LENGTH / 2, 0, o);
  const [hx2, hy2] = place(LENGTH / 2, WIDTH, o);
  nodes.push(
    { tag: "rect", attrs: { ...box([0, 0], [LENGTH, WIDTH], o), ...line } },
    { tag: "path", attrs: { d: `M${f(hx1)} ${f(hy1)}L${f(hx2)} ${f(hy2)}`, ...line } },
    { tag: "circle", attrs: { cx: f(cx), cy: f(cy), r: 9.15 * UNIT, ...line } },
    { tag: "circle", attrs: { cx: f(cx), cy: f(cy), r: f(weight * 1.6), fill: COLORS.line, fillOpacity: 0.85 } },
  );

  for (const end of [0, 1] as const) {
    const goalLine = end ? LENGTH : 0;
    const inward = end ? -1 : 1;
    const spot: Metres = [goalLine + inward * 11, mid];
    const [sx, sy] = place(spot[0], spot[1], o);
    // The part of the 9.15 m circle around the penalty mark that falls outside the penalty area.
    const reach = Math.acos(5.5 / 9.15);
    const facing = end ? Math.PI : 0;
    nodes.push(
      { tag: "rect", attrs: { ...box([goalLine, mid - 20.16], [goalLine + inward * 16.5, mid + 20.16], o), ...line } },
      { tag: "rect", attrs: { ...box([goalLine, mid - 9.16], [goalLine + inward * 5.5, mid + 9.16], o), ...line } },
      { tag: "circle", attrs: { cx: f(sx), cy: f(sy), r: f(weight * 1.3), fill: COLORS.line, fillOpacity: 0.85 } },
      { tag: "path", attrs: { d: arc(spot, 9.15, facing - reach, facing + reach, o), ...line } },
      {
        tag: "rect",
        attrs: {
          ...box([goalLine, mid - 3.66], [goalLine - inward * 2, mid + 3.66], o),
          fill: COLORS.line,
          fillOpacity: 0.1,
          stroke: COLORS.line,
          strokeOpacity: 0.9,
          strokeWidth: weight,
        },
      },
    );
    for (const side of [0, 1] as const) {
      const corner: Metres = [goalLine, side ? WIDTH : 0];
      // A quarter circle that opens into the field from each corner.
      const start = end === 0 ? (side ? -Math.PI / 2 : 0) : side ? Math.PI : Math.PI / 2;
      nodes.push({ tag: "path", attrs: { d: arc(corner, 1, start, start + Math.PI / 2, o), ...line } });
    }
  }
  return nodes;
}

// ---------------------------------------------------------------- drawings

/** Line weight of a drawing, in drawing units. */
export function strokeWeight(scale: number): number {
  return f(clamp(4.2 * scale, 2.5, 6) / scale);
}

function freehand(points: [number, number][]): string {
  if (points.length === 2) return `M${f(points[0][0])} ${f(points[0][1])}L${f(points[1][0])} ${f(points[1][1])}`;
  let d = `M${f(points[0][0])} ${f(points[0][1])}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const [nx, ny] = points[i + 1];
    d += `Q${f(x)} ${f(y)} ${f((x + nx) / 2)} ${f((y + ny) / 2)}`;
  }
  const [lx, ly] = points[points.length - 1];
  return `${d}L${f(lx)} ${f(ly)}`;
}

/** The shaft and the head of an arrow from `a` to `b`, in drawing units. The head ends exactly on `b`. */
export function arrowGeometry(a: [number, number], b: [number, number], weight: number): { shaft: string; head: string } {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const ux = (b[0] - a[0]) / length, uy = (b[1] - a[1]) / length;
  const headLength = Math.min(weight * 4.4, length * 0.6);
  const half = headLength * 0.48;
  const bx = b[0] - ux * headLength, by = b[1] - uy * headLength;
  return {
    shaft: `M${f(a[0])} ${f(a[1])}L${f(bx + ux * weight * 0.5)} ${f(by + uy * weight * 0.5)}`,
    head: `M${f(b[0])} ${f(b[1])}L${f(bx - uy * half)} ${f(by + ux * half)}L${f(bx + uy * half)} ${f(by - ux * half)}Z`,
  };
}

/** One drawing: a dark line underneath so it reads on light and dark grass, then the colour. */
export function strokeNodes(stroke: Stroke, { orientation, scale }: Look): Node[] {
  const weight = strokeWeight(scale);
  const under = { fill: "none", stroke: COLORS.shade, strokeOpacity: 0.5, strokeWidth: f(weight + 2.4 / scale), strokeLinecap: "round", strokeLinejoin: "round" };
  const over = { fill: "none", stroke: INK[stroke.ink].color, strokeWidth: weight, strokeLinecap: "round", strokeLinejoin: "round" };
  const points = stroke.points.map((p) => toView(p, orientation));
  if (stroke.kind === "free") {
    const d = freehand(points);
    return [{ tag: "path", attrs: { d, ...under } }, { tag: "path", attrs: { d, ...over } }];
  }
  const { shaft, head } = arrowGeometry(points[0], points[points.length - 1], weight);
  return [
    { tag: "path", attrs: { d: shaft, ...under } },
    { tag: "path", attrs: { d: head, ...under, fill: COLORS.shade, fillOpacity: 0.5 } },
    { tag: "path", attrs: { d: shaft, ...over } },
    { tag: "path", attrs: { d: head, fill: INK[stroke.ink].color, stroke: INK[stroke.ink].color, strokeWidth: f(weight * 0.4), strokeLinejoin: "round" } },
  ];
}

// ---------------------------------------------------------------- tokens

export type TokenKind = "home" | "away" | "home-keeper" | "away-keeper" | "ball";

/** A token drawn around 0,0: the caller moves it into place. Flat on purpose, like a magnet on a board. */
export function tokenNodes(kind: TokenKind, label: string, { scale, token: d }: Look): Node[] {
  const shadow: Node = { tag: "ellipse", attrs: { cx: f(d * 0.04), cy: f(d * 0.09), rx: f(d * 0.5), ry: f(d * 0.48), fill: COLORS.shade, fillOpacity: 0.38 } };
  if (kind === "ball") {
    const r = d * 0.3;
    const edge = f(Math.max(1.2 / scale, r * 0.12));
    let patch = "";
    let seams = "";
    for (let i = 0; i < 5; i++) {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      const x = Math.cos(angle), y = Math.sin(angle);
      patch += `${i ? "L" : "M"}${f(x * r * 0.42)} ${f(y * r * 0.42)}`;
      seams += `M${f(x * r * 0.42)} ${f(y * r * 0.42)}L${f(x * r * 0.9)} ${f(y * r * 0.9)}`;
    }
    return [
      { tag: "ellipse", attrs: { cx: f(r * 0.1), cy: f(r * 0.28), rx: f(r), ry: f(r * 0.95), fill: COLORS.shade, fillOpacity: 0.4 } },
      { tag: "circle", attrs: { cx: 0, cy: 0, r: f(r - edge / 2), fill: COLORS.ball, stroke: COLORS.ballInk, strokeWidth: edge } },
      { tag: "path", attrs: { d: `${patch}Z`, fill: COLORS.ballInk } },
      { tag: "path", attrs: { d: seams, fill: "none", stroke: COLORS.ballInk, strokeWidth: f(edge * 0.8), strokeLinecap: "round" } },
    ];
  }
  const keeper = kind.endsWith("keeper");
  const kit = kind.startsWith("home") ? COLORS.home : COLORS.away;
  const rim = f(keeper ? d * 0.1 : Math.max(1.5 / scale, d * 0.06));
  const size = f(d * (label.length > 1 ? 0.42 : 0.48));
  return [
    shadow,
    { tag: "circle", attrs: { cx: 0, cy: 0, r: f(d / 2 - rim / 2), fill: keeper ? COLORS.keeper : kit, stroke: keeper ? kit : COLORS.number, strokeWidth: rim } },
    {
      tag: "text",
      attrs: { x: 0, y: f(size * 0.355), textAnchor: "middle", fontFamily: FONT, fontSize: size, fontWeight: 800, fill: keeper ? kit : COLORS.number },
      text: label,
    },
  ];
}

/** The ring around the token that has the keyboard focus or is being dragged. */
export function ringNodes(kind: TokenKind, { scale, token: d }: Look): Node[] {
  const r = (kind === "ball" ? d * 0.3 : d / 2) + 3.5 / scale;
  return [
    { tag: "circle", attrs: { cx: 0, cy: 0, r: f(r), fill: "none", stroke: COLORS.shade, strokeOpacity: 0.7, strokeWidth: f(4.5 / scale) } },
    { tag: "circle", attrs: { cx: 0, cy: 0, r: f(r), fill: "none", stroke: COLORS.focus, strokeWidth: f(2.5 / scale) } },
  ];
}

export function tokenKind(side: "home" | "away", index: number): TokenKind {
  return index === 0 ? `${side}-keeper` : side;
}

export function tokenAt(point: Point, orientation: Orientation): [number, number] {
  const [x, y] = toView(point, orientation);
  return [f(x), f(y)];
}
