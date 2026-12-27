// The board as text, for localStorage. Whatever comes back is checked before it is trusted.

import { PLAYERS, isFormation } from "./formations.ts";
import type { Point } from "./formations.ts";
import { INKS, MAX_POINTS, MAX_STEPS, MAX_STROKES, clampPoint, goToStep, still } from "./state.ts";
import type { Board, Frame, Ink, Stroke, Team } from "./state.ts";

export const STORAGE_KEY = "soccerboard.board.v1";
const VERSION = 1;

export function serialize(board: Board): string {
  const team = (t: Team) => ({ f: t.formation, p: t.players });
  return JSON.stringify({
    v: VERSION,
    home: team(board.home),
    away: team(board.away),
    ball: board.ball,
    strokes: board.strokes.map((s) => ({ k: s.kind, c: s.ink, p: s.points })),
    // Only a board with a play writes its steps, so boards stored before plays existed read the same.
    ...(board.steps.length > 1 ? { steps: board.steps.map((f) => [f.home, f.away, f.ball]), step: board.step } : null),
  });
}

function point(value: unknown): Point | null {
  if (!Array.isArray(value) || value.length !== 2) return null;
  const [x, y] = value;
  if (typeof x !== "number" || typeof y !== "number" || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  return clampPoint([x, y]);
}

function team(value: unknown): Team | null {
  if (!value || typeof value !== "object") return null;
  const { f, p } = value as { f?: unknown; p?: unknown };
  if (!isFormation(f)) return null;
  const players = eleven(p);
  return players ? { formation: f, players } : null;
}

function eleven(value: unknown): Point[] | null {
  if (!Array.isArray(value) || value.length !== PLAYERS) return null;
  const players = value.map(point);
  return players.every((q): q is Point => q !== null) ? players : null;
}

function frame(value: unknown): Frame | null {
  if (!Array.isArray(value) || value.length !== 3) return null;
  const home = eleven(value[0]), away = eleven(value[1]), ball = point(value[2]);
  return home && away && ball ? { home, away, ball } : null;
}

function stroke(value: unknown): Stroke | null {
  if (!value || typeof value !== "object") return null;
  const { k, c, p } = value as { k?: unknown; c?: unknown; p?: unknown };
  if (k !== "free" && k !== "arrow") return null;
  if (typeof c !== "string" || !(INKS as readonly string[]).includes(c)) return null;
  if (!Array.isArray(p) || p.length < 2 || p.length > MAX_POINTS) return null;
  if (k === "arrow" && p.length !== 2) return null;
  const points = p.map(point);
  return points.every((q): q is Point => q !== null) ? { kind: k, ink: c as Ink, points } : null;
}

/** The stored board, or null when there is none or it cannot be read: the caller then shows the default one. */
export function parse(text: string | null | undefined): Board | null {
  if (!text) return null;
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  const raw = data as { v?: unknown; home?: unknown; away?: unknown; ball?: unknown; strokes?: unknown; steps?: unknown; step?: unknown };
  if (raw.v !== VERSION) return null;
  const home = team(raw.home);
  const away = team(raw.away);
  const ball = point(raw.ball);
  if (!home || !away || !ball || !Array.isArray(raw.strokes)) return null;
  // A drawing that cannot be read is dropped; the lineups are worth keeping without it.
  const strokes = raw.strokes.map(stroke).filter((s): s is Stroke => s !== null).slice(-MAX_STROKES);
  const board = still(home, away, ball, strokes);
  // A play that cannot be read is dropped too, and the step on screen stays.
  if (!Array.isArray(raw.steps) || raw.steps.length < 2 || raw.steps.length > MAX_STEPS) return board;
  const steps = raw.steps.map(frame);
  const step = raw.step;
  if (!steps.every((f): f is Frame => f !== null) || typeof step !== "number" || !Number.isInteger(step) || !steps[step]) return board;
  return goToStep({ ...board, steps, step: -1 }, step);
}
