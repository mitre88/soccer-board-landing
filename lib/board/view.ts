// From the field to the drawing and back. The board keeps one set of positions and the view turns them:
// a vertical pitch on an upright phone, a horizontal one everywhere else. Nothing is stretched.

import type { Point } from "./formations.ts";

export type Orientation = "landscape" | "portrait";

/** Drawing units per metre. */
export const UNIT = 10;
export const LENGTH = 105;
export const WIDTH = 68;
/** Grass outside the lines, in metres. */
export const APRON = 3;

const LONG = (LENGTH + APRON * 2) * UNIT;
const SHORT = (WIDTH + APRON * 2) * UNIT;

export function viewSize(orientation: Orientation): { width: number; height: number } {
  return orientation === "landscape" ? { width: LONG, height: SHORT } : { width: SHORT, height: LONG };
}

/**
 * A spot given in metres (along the pitch from the home goal line, across it from the x = 0 touchline)
 * as drawing units. Upright: home at the top. Sideways: the same pitch turned a quarter, home on the left.
 */
export function place(along: number, across: number, orientation: Orientation): [number, number] {
  return orientation === "portrait"
    ? [(APRON + across) * UNIT, (APRON + along) * UNIT]
    : [(APRON + along) * UNIT, (APRON + WIDTH - across) * UNIT];
}

export function toView([x, y]: Point, orientation: Orientation): [number, number] {
  return place(y * LENGTH, x * WIDTH, orientation);
}

/** The field point under a spot of the drawing. It may fall outside 0..1: the caller clamps it. */
export function toField(vx: number, vy: number, orientation: Orientation): Point {
  return orientation === "portrait"
    ? [(vx / UNIT - APRON) / WIDTH, (vy / UNIT - APRON) / LENGTH]
    : [(APRON + WIDTH - vy / UNIT) / WIDTH, (vx / UNIT - APRON) / LENGTH];
}

/** An arrow key moves a token the way the key points on screen, whichever way the pitch is turned. */
export function nudge([x, y]: Point, dx: number, dy: number, metres: number, orientation: Orientation): Point {
  return orientation === "portrait"
    ? [x + (dx * metres) / WIDTH, y + (dy * metres) / LENGTH]
    : [x - (dy * metres) / WIDTH, y + (dx * metres) / LENGTH];
}
