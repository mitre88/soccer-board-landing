// Vectors in metres and unit quaternions, as plain tuples. World axes: x across the pitch, y up,
// z along it, with the origin on the centre spot; home defends z < 0.

import type { Point } from "../board/formations.ts";

export type V2 = readonly [number, number];
export type V3 = readonly [number, number, number];
/** x, y, z, w */
export type Quat = readonly [number, number, number, number];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const size = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V3): V3 => {
  const length = size(a);
  return length > 1e-9 ? scale(a, 1 / length) : [0, 0, 0];
};

export const clamp = (n: number, low: number, high: number): number => Math.min(high, Math.max(low, n));
export const mix = (a: number, b: number, share: number): number => a + (b - a) * share;
export const smooth = (x: number): number => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};

/** The short way from one angle to another, in radians. */
export const turnTo = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export const IDENTITY: Quat = [0, 0, 0, 1];

export function spin(angle: number, axis: V3): Quat {
  const a = scale(unit(axis), Math.sin(angle / 2));
  return [a[0], a[1], a[2], Math.cos(angle / 2)];
}

/** Applies `b` first, then `a`. */
export function multiply(a: Quat, b: Quat): Quat {
  const q: Quat = [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
  const n = Math.hypot(...q);
  return n > 1e-12 ? [q[0] / n, q[1] / n, q[2] / n, q[3] / n] : IDENTITY;
}

export function rotate(q: Quat, p: V3): V3 {
  const u: V3 = [q[0], q[1], q[2]];
  const t = scale(cross(u, p), 2);
  return add(add(p, scale(t, q[3])), cross(u, t));
}

/** From a board point (0 to 1 on both axes) to metres from the centre spot. */
export const toMetres = ([x, y]: Point): V2 => [(x - 0.5) * PITCH.width, (y - 0.5) * PITCH.length];

/** An 11-a-side pitch (IFAB Law 1), in metres. */
export const PITCH = {
  length: 105,
  width: 68,
  apron: 3,
  line: 0.12,
  centreCircle: 9.15,
  goalWidth: 7.32,
  goalHeight: 2.44,
  netDepth: 2,
  goalArea: [18.32, 5.5],
  penaltyArea: [40.32, 16.5],
  penaltyMark: 11,
  corner: 1,
  stripes: 20,
} as const;
