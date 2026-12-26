// An orbiting camera that frames the pitch or follows the ball (SoccerBoard/Core/Scene3D/CameraRig.swift).

import { PITCH, add, clamp, cross, dot, scale, sub, unit } from "./math.ts";
import type { V3 } from "./math.ts";

export const FIELD_OF_VIEW = 32;
export const CAMERAS = ["broadcast", "behind", "ball"] as const;
export type CameraName = (typeof CAMERAS)[number];

export interface Rig {
  target: V3;
  /** Degrees around y; 0 stands on the +z side looking at −z. */
  azimuth: number;
  elevation: number;
  distance: number;
}

const RADIANS = Math.PI / 180;

export function eye({ target, azimuth, elevation, distance }: Rig): V3 {
  const a = azimuth * RADIANS, e = elevation * RADIANS;
  return add(target, scale([Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)], distance));
}

function axes(rig: Rig): { right: V3; up: V3; back: V3 } {
  const back = unit(sub(eye(rig), rig.target));
  const right = unit(cross([0, 1, 0], back));
  return { right, up: cross(back, right), back };
}

/** Where a point lands on screen, from −1 to 1 on both axes, and its depth in metres. */
export function project(rig: Rig, p: V3, aspect: number): { x: number; y: number; depth: number } {
  const { right, up, back } = axes(rig);
  const d = sub(p, eye(rig));
  const depth = -dot(d, back);
  const k = 1 / (Math.tan((FIELD_OF_VIEW * RADIANS) / 2) * Math.max(depth, 1e-6));
  return { x: (dot(d, right) * k) / aspect, y: dot(d, up) * k, depth };
}

/** The whole pitch from one of the presets. On a wide screen home is on the left; on a tall one, at the far end. */
export function preset(name: CameraName, aspect: number): Rig {
  const wide = aspect > 1;
  const angles =
    name === "behind"
      ? { azimuth: 180, elevation: wide ? 24 : 46 }
      : { azimuth: wide ? -90 : -13, elevation: wide ? (aspect > 1.7 ? 32 : 40) : 52 };
  return fit({ target: [0, 0, 0], distance: 120, ...angles }, aspect);
}

/** How low on screen the near edge of the pitch sits: what is left over goes to the stands behind it. */
const FLOOR = 0.86;

/** Moves the target and the distance until the pitch fills the frame. */
export function fit(rig: Rig, aspect: number, margin = 0.95): Rig {
  const x = PITCH.width / 2 + PITCH.apron * 0.6, z = PITCH.length / 2 + PITCH.apron * 0.6;
  const corners: V3[] = [[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]];
  const tangent = Math.tan((FIELD_OF_VIEW * RADIANS) / 2);
  const settle = (distance: number): Rig | null => {
    let next: Rig = { ...rig, distance, target: [0, 0, 0] };
    const { right, back } = axes(next);
    const forward = unit([-back[0], 0, -back[2]]);
    const lift = Math.max(Math.sin(rig.elevation * RADIANS), 0.2);
    for (let i = 0; i < 14; i++) {
      const p = corners.map((c) => project(next, c, aspect));
      if (p.some((q) => q.depth <= 1)) return null;
      const middle = (values: number[]) => (Math.max(...values) + Math.min(...values)) / 2;
      const target = add(
        add(next.target, scale(right, middle(p.map((q) => q.x)) * tangent * distance * aspect * 0.8)),
        scale(forward, (((Math.min(...p.map((q) => q.y)) + FLOOR) * tangent * distance) / lift) * 0.6),
      );
      next = { ...next, target };
    }
    const fits = corners.every((c) => {
      const p = project(next, c, aspect);
      return p.depth > 1 && Math.abs(p.x) < margin && Math.abs(p.y) < margin;
    });
    return fits ? next : null;
  };
  let near = 5, farthest = 1500, best = rig;
  for (let i = 0; i < 24; i++) {
    const middle = (near + farthest) / 2;
    const found = settle(middle);
    if (found) {
      best = found;
      farthest = middle;
    } else near = middle;
  }
  return best;
}

/** A drag, in pixels. */
export const orbit = (rig: Rig, dx: number, dy: number): Rig => ({
  ...rig,
  azimuth: rig.azimuth - dx * 0.32,
  elevation: clamp(rig.elevation + dy * 0.22, 9, 88),
});

export const zoom = (rig: Rig, factor: number): Rig => ({ ...rig, distance: clamp(rig.distance / Math.max(factor, 0.05), 9, 420) });

/** Closes in on the ball and keeps it in the middle of the action. */
export const follow = (rig: Rig, ball: V3): Rig => ({
  ...rig,
  target: [ball[0] * 0.86, 1, ball[2] * 0.96],
  distance: clamp(rig.distance * 0.36, 9, 90),
  elevation: Math.min(rig.elevation, 60) * 0.62,
});

/** One frame of smooth travel; `rate` is roughly how many times the gap closes each second. */
export function travel(rig: Rig, goal: Rig, seconds: number, rate = 3.2): Rig {
  const share = 1 - Math.exp(-rate * Math.max(seconds, 0));
  const turn = ((((goal.azimuth - rig.azimuth) % 360) + 540) % 360) - 180;
  return {
    target: add(rig.target, scale(sub(goal.target, rig.target), share)),
    azimuth: rig.azimuth + turn * share,
    elevation: rig.elevation + (goal.elevation - rig.elevation) * share,
    distance: rig.distance + (goal.distance - rig.distance) * share,
  };
}

/** Seen with the whole pitch in frame, true-size players are specks, so they grow a little. */
export const figureScale = (distance: number): number => clamp(distance / 62, 1, 2.4);
