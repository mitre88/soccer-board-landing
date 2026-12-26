// The board as plain data, and every change to it as a function that returns a new board.

import { FORMATIONS, PLAYERS, lineup, roles, round4 } from "./formations.ts";
import type { FormationName, Point, Role, Side } from "./formations.ts";

export type StrokeKind = "free" | "arrow";
export type Tool = "move" | StrokeKind;

export const INKS = ["chalk", "sun", "sky"] as const;
export type Ink = (typeof INKS)[number];

export interface Stroke {
  kind: StrokeKind;
  ink: Ink;
  points: Point[];
}

export interface Team {
  formation: FormationName;
  players: Point[];
}

/** Where everybody stands when a step of a play begins. */
export interface Frame {
  home: Point[];
  away: Point[];
  ball: Point;
}

export interface Board {
  home: Team;
  away: Team;
  ball: Point;
  strokes: Stroke[];
  /** The play, step by step. `steps[step]` always matches the players and the ball above. */
  steps: Frame[];
  step: number;
}

/** `home-0` … `home-10`, `away-0` … `away-10`, or `ball`. */
export type TokenId = `${Side}-${number}` | "ball";

export const MAX_STROKES = 80;
export const MAX_POINTS = 240;
export const MAX_STEPS = 12;
export const CENTRE: Point = [0.5, 0.5];

const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));

export function clampPoint([x, y]: Point): Point {
  return [round4(clamp01(x)), round4(clamp01(y))];
}

function team(formation: FormationName, side: Side): Team {
  return { formation, players: lineup(formation, side).map((slot) => slot.point) };
}

/** What a first visit shows: two different shapes facing each other and the ball on the centre spot. */
export function defaultBoard(): Board {
  return still(team("4-3-3", "home"), team("4-4-2", "away"), CENTRE, []);
}

/** A board with a single step: players standing, no play yet. */
export function still(home: Team, away: Team, ball: Point, strokes: Stroke[]): Board {
  return { home, away, ball, strokes, steps: [{ home: home.players, away: away.players, ball }], step: 0 };
}

/** Changes who stands where in the step on screen, and keeps the play in agreement with it. */
function place(board: Board, change: Partial<Frame>): Board {
  const frame: Frame = { home: board.home.players, away: board.away.players, ball: board.ball, ...change };
  return {
    ...board,
    home: { ...board.home, players: frame.home },
    away: { ...board.away, players: frame.away },
    ball: frame.ball,
    steps: board.steps.map((step, i) => (i === board.step ? frame : step)),
  };
}

export function setFormation(board: Board, side: Side, formation: FormationName): Board {
  const next = team(formation, side);
  return place({ ...board, [side]: next }, { [side]: next.players });
}

// ---------------------------------------------------------------- the steps of a play

export function goToStep(board: Board, step: number): Board {
  const at = Math.min(Math.max(step, 0), board.steps.length - 1);
  if (at === board.step) return board;
  return place({ ...board, step: at }, board.steps[at]);
}

/** A new step after the one on screen. It starts as a copy: move the players and the ball to where they end up. */
export function addStep(board: Board): Board {
  if (board.steps.length >= MAX_STEPS) return board;
  const steps = [...board.steps.slice(0, board.step + 1), board.steps[board.step], ...board.steps.slice(board.step + 1)];
  return { ...board, steps, step: board.step + 1 };
}

export function removeStep(board: Board): Board {
  if (board.steps.length < 2) return board;
  const steps = board.steps.filter((_, i) => i !== board.step);
  const step = Math.max(board.step - 1, 0);
  return place({ ...board, steps, step }, steps[step]);
}

/** Reach of a player's feet: a ball let go this close, in metres, belongs to that player. */
const FEET = 3.15;

/** Who has the ball at a step: the nearest player within reach, or nobody. */
export function holder(frame: Frame): TokenId | null {
  if (inGoal(frame.ball)) return null;
  let best: TokenId | null = null;
  let nearest = FEET;
  for (const side of ["home", "away"] as const) {
    frame[side].forEach((point, i) => {
      const distance = metres(point, frame.ball);
      if (distance < nearest) {
        nearest = distance;
        best = `${side}-${i}`;
      }
    });
  }
  return best;
}

/** A ball let go on the goal line, between the posts, is a shot. */
export function inGoal([x, y]: Point): boolean {
  return Math.abs((x - 0.5) * 68) < 3.66 && Math.min(y, 1 - y) * 105 < 1.26;
}

export function parseToken(id: TokenId): { side: Side; index: number } | null {
  if (id === "ball") return null;
  const [side, index] = id.split("-");
  return { side: side as Side, index: Number(index) };
}

export function tokenPoint(board: Board, id: TokenId): Point {
  const player = parseToken(id);
  return player ? board[player.side].players[player.index] : board.ball;
}

export function moveToken(board: Board, id: TokenId, to: Point): Board {
  const point = clampPoint(to);
  const player = parseToken(id);
  if (!player) return place(board, { ball: point });
  const from = board[player.side].players[player.index];
  const players = board[player.side].players.map((p, i) => (i === player.index ? point : p));
  // Whoever has the ball takes it along.
  const carries = holder(board.steps[board.step]) === id;
  const ball = carries ? clampPoint([board.ball[0] + point[0] - from[0], board.ball[1] + point[1] - from[1]]) : board.ball;
  return place(board, { [player.side]: players, ball });
}

export function samePoint(a: Point, b: Point): boolean {
  return Math.abs(a[0] - b[0]) < 0.0005 && Math.abs(a[1] - b[1]) < 0.0005;
}

/** Distance between two field points in metres (the field is 68 m by 105 m). */
export function metres(a: Point, b: Point): number {
  return Math.hypot((a[0] - b[0]) * 68, (a[1] - b[1]) * 105);
}

/** Ramer-Douglas-Peucker in metres: a hand-drawn line keeps its shape with far fewer points. */
export function simplify(points: Point[], tolerance = 0.25): Point[] {
  if (points.length < 3) return points.slice();
  const keep = new Array<boolean>(points.length).fill(false);
  keep[0] = keep[points.length - 1] = true;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [first, last] = stack.pop()!;
    const ax = points[first][0] * 68, ay = points[first][1] * 105;
    const bx = points[last][0] * 68, by = points[last][1] * 105;
    const length = Math.hypot(bx - ax, by - ay);
    let worst = 0, index = -1;
    for (let i = first + 1; i < last; i++) {
      const px = points[i][0] * 68, py = points[i][1] * 105;
      const distance = length === 0
        ? Math.hypot(px - ax, py - ay)
        : Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / length;
      if (distance > worst) { worst = distance; index = i; }
    }
    if (worst > tolerance && index > 0) {
      keep[index] = true;
      stack.push([first, index], [index, last]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

/**
 * Turns the raw points of a gesture into a stroke, or null when it is too short to mean anything
 * (a tap, a slip of the finger). An arrow keeps only its two ends.
 */
export function makeStroke(kind: StrokeKind, ink: Ink, raw: Point[]): Stroke | null {
  if (raw.length < 2) return null;
  const clamped = raw.map(clampPoint);
  if (kind === "arrow") {
    const points = [clamped[0], clamped[clamped.length - 1]];
    return metres(points[0], points[1]) < 1.5 ? null : { kind, ink, points };
  }
  let travelled = 0;
  for (let i = 1; i < clamped.length; i++) travelled += metres(clamped[i - 1], clamped[i]);
  if (travelled < 1.5) return null;
  let points = simplify(clamped);
  for (let tolerance = 0.5; points.length > MAX_POINTS; tolerance *= 2) points = simplify(clamped, tolerance);
  return { kind, ink, points };
}

export function addStroke(board: Board, stroke: Stroke): Board {
  return { ...board, strokes: [...board.strokes, stroke].slice(-MAX_STROKES) };
}

export function clearStrokes(board: Board): Board {
  return board.strokes.length ? { ...board, strokes: [] } : board;
}

export function role(board: Board, side: Side, index: number): Role {
  return roles(board[side].formation)[index];
}

const ROLE_NAME: Record<Role, string> = { GK: "goalkeeper", DEF: "defender", MID: "midfielder", FWD: "forward" };

/** How a screen reader names a token: "Home 9, forward". */
export function tokenName(board: Board, id: TokenId): string {
  const player = parseToken(id);
  if (!player) return "Ball";
  const sideName = player.side === "home" ? "Home" : "Away";
  return `${sideName} ${player.index + 1}, ${ROLE_NAME[role(board, player.side, player.index)]}`;
}

/** Where a token stands, in words, from the point of view of its own team. */
export function zone(id: TokenId, [x, y]: Point): string {
  const player = parseToken(id);
  const depth = !player || player.side === "home" ? y : 1 - y;
  // Home plays towards y = 1, so its own left is the high end of x; away looks the other way.
  const across = !player || player.side === "home" ? 1 - x : x;
  const third = depth < 1 / 3 ? "defensive third" : depth < 2 / 3 ? "middle third" : "attacking third";
  const lane = across < 1 / 3 ? "left" : across < 2 / 3 ? "centre" : "right";
  return player ? `${third}, ${lane}` : `${lane} of the pitch, ${Math.round(y * 105)} metres from the home goal line`;
}

export function sameBoard(a: Board, b: Board): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

export { FORMATIONS, PLAYERS };
export type { FormationName, Point, Role, Side };
