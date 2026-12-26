// Joint angles for the articulated player, from speed, stride and action.
// The same poses as the app (SoccerBoard/Core/Play/PlayerPose.swift).

import { add, clamp, multiply, rotate, smooth, spin } from "./math.ts";
import type { Quat, V3 } from "./math.ts";

export type Action =
  | { kind: "kick"; progress: number }
  /** `side` is +1 towards the keeper's left; `reach` is how far the hips travel. */
  | { kind: "dive"; progress: number; side: number; height: number; reach: number }
  | { kind: "celebrate"; progress: number };

export const KICK_LENGTH = 0.62;
/** Share of a kick at which the foot meets the ball. */
export const CONTACT = 0.46;

const HIPS = 0, CHEST = 1, HEAD = 2, L_SHOULDER = 3, L_ELBOW = 4, R_SHOULDER = 5, R_ELBOW = 6;
const L_HIP = 7, L_KNEE = 8, L_ANKLE = 9, R_HIP = 10, R_KNEE = 11, R_ANKLE = 12;

export const STANDING_HIPS = 0.95;
const THIGH = 0.44, SHIN = 0.41, SOLE = 0.08;

/** Parent and place of each joint, in metres, standing straight and facing +z (the left side is +x). */
export const JOINTS: readonly { parent: number; at: V3 }[] = [
  { parent: -1, at: [0, STANDING_HIPS, 0] },
  { parent: HIPS, at: [0, 0.09, 0] },
  { parent: CHEST, at: [0, 0.46, -0.01] },
  { parent: CHEST, at: [0.19, 0.39, -0.006] },
  { parent: L_SHOULDER, at: [0, -0.29, 0] },
  { parent: CHEST, at: [-0.19, 0.39, -0.006] },
  { parent: R_SHOULDER, at: [0, -0.29, 0] },
  { parent: HIPS, at: [0.092, -0.02, -0.004] },
  { parent: L_HIP, at: [0, -THIGH, 0] },
  { parent: L_KNEE, at: [0, -SHIN, 0] },
  { parent: HIPS, at: [-0.092, -0.02, -0.004] },
  { parent: R_HIP, at: [0, -THIGH, 0] },
  { parent: R_KNEE, at: [0, -SHIN, 0] },
];

/** Radians about x, y and z for each joint, applied z first and y last, and a shift of the hips. */
export interface Pose {
  angles: V3[];
  shift: V3;
}

/** Metres covered by two steps at a speed. */
export const strideLength = (speed: number): number => 1.05 + 0.44 * Math.min(speed, 9);

const { sin, cos, PI, max, min } = Math;

/** `clock` moves the breathing of a body at rest. */
export function pose(speed: number, stride: number, clock: number, action: Action | null, keeper: boolean): Pose {
  let p = blend(standing(clock, keeper), running(speed, stride), smooth(speed / 0.9));
  if (action?.kind === "dive") return diving(action.progress, action.side, action.height, action.reach, p);
  if (action?.kind === "kick") p = blend(p, kicking(action.progress), smooth(action.progress / 0.18) * smooth((1 - action.progress) / 0.25));
  if (action?.kind === "celebrate") p = blend(p, celebrating(clock), smooth(action.progress));
  return plant(p);
}

function make(joints: Record<number, V3>): Pose {
  return { angles: JOINTS.map((_, j) => joints[j] ?? [0, 0, 0]), shift: [0, 0, 0] };
}

function standing(clock: number, keeper: boolean): Pose {
  const breath = sin(clock * 1.7) * 0.015, sway = sin(clock * 0.8) * 0.02;
  const crouch = keeper ? 0.42 : 0.13, spread = keeper ? 0.3 : 0.12;
  const arm = keeper ? -0.5 : 0.05, elbow = keeper ? -0.9 : -0.35;
  return make({
    [HIPS]: [0, 0, sway * 0.5],
    [CHEST]: [crouch * 0.55 + breath, sway, -sway * 0.5],
    [HEAD]: [-crouch * 0.45 - breath, 0, 0],
    [L_HIP]: [-crouch, 0.12, spread * 0.55],
    [R_HIP]: [-crouch, -0.12, -spread * 0.55],
    [L_KNEE]: [crouch * 1.75, 0, 0],
    [R_KNEE]: [crouch * 1.75, 0, 0],
    [L_ANKLE]: [-crouch * 0.75, 0, -spread * 0.5],
    [R_ANKLE]: [-crouch * 0.75, 0, spread * 0.5],
    [L_SHOULDER]: [arm + breath, 0, 0.14 + spread],
    [R_SHOULDER]: [arm + breath, 0, -0.14 - spread],
    [L_ELBOW]: [elbow, 0, 0],
    [R_ELBOW]: [elbow, 0, 0],
  });
}

/** Walking and running are one cycle whose reach grows with speed. */
function running(speed: number, stride: number): Pose {
  const run = smooth((speed - 1.2) / 4.8);
  const reach = 0.4 + 0.46 * run, lead = 0.06 + 0.24 * run;
  const leg = (phase: number) => {
    const swing = (0.5 + 0.5 * cos(phase - 0.45)) ** 2; // the leg travels forward
    const support = (0.5 - 0.5 * cos(phase - 0.2)) ** 2;
    return {
      hip: -(lead + reach * sin(phase)),
      knee: 0.1 + 0.14 * run + (0.85 + 0.95 * run) * swing,
      ankle: 0.22 * swing + (0.12 + 0.35 * run) * max(0, -sin(phase)) * (1 - support * 0.5) - 0.1,
    };
  };
  const left = leg(stride), right = leg(stride + PI);
  const s = sin(stride), twist = s * (0.08 + 0.1 * run), swing = 0.42 + 0.42 * run;
  return make({
    [HIPS]: [0.03 + 0.05 * run, -twist, s * 0.03],
    [CHEST]: [0.05 + 0.17 * run, twist * 2.1, -s * 0.04],
    [HEAD]: [-0.05 - 0.15 * run, -twist * 1.1, 0],
    [L_HIP]: [left.hip, 0, 0.02],
    [R_HIP]: [right.hip, 0, -0.02],
    [L_KNEE]: [left.knee, 0, 0],
    [R_KNEE]: [right.knee, 0, 0],
    [L_ANKLE]: [left.ankle, 0, 0],
    [R_ANKLE]: [right.ankle, 0, 0],
    // Arms swing against the legs.
    [L_SHOULDER]: [s * swing + 0.1 * run, 0, 0.13 + 0.05 * run],
    [R_SHOULDER]: [-s * swing + 0.1 * run, 0, -0.13 - 0.05 * run],
    [L_ELBOW]: [-0.35 - 1.1 * run + s * 0.25, 0, 0],
    [R_ELBOW]: [-0.35 - 1.1 * run - s * 0.25, 0, 0],
  });
}

/** A right-footed instep strike: plant, wind up, hit at `CONTACT`, follow through. */
function kicking(t: number): Pose {
  const c = CONTACT;
  const key = (...values: [number, number][]): number => {
    const next = values.findIndex(([time]) => time >= t);
    if (next < 0) return values[values.length - 1][1];
    if (next === 0) return values[0][1];
    const [t0, a] = values[next - 1], [t1, b] = values[next];
    return a + (b - a) * smooth((t - t0) / (t1 - t0));
  };
  return make({
    [R_HIP]: [key([0, 0.1], [c * 0.6, 0.72], [c, -0.42], [0.74, -1.25], [1, -0.35]), 0, -0.1],
    [R_KNEE]: [key([0, 0.4], [c * 0.62, 1.55], [c, 0.22], [0.74, 0.12], [1, 0.6]), 0, 0],
    [R_ANKLE]: [key([0, 0.1], [c * 0.6, 0.6], [c, 0.62], [0.74, 0.5], [1, 0]), 0, 0],
    [L_HIP]: [key([0, -0.5], [c * 0.6, -0.36], [c, -0.12], [1, 0.12]), 0, 0.06],
    [L_KNEE]: [key([0, 0.35], [c, 0.42], [1, 0.25]), 0, 0],
    [L_ANKLE]: [key([0, 0.1], [c, -0.28], [1, -0.2]), 0, 0],
    [HIPS]: [0, key([0, 0], [c * 0.6, -0.42], [c, 0.08], [0.74, 0.35], [1, 0.05]), 0.06],
    [CHEST]: [
      key([0, 0.05], [c * 0.6, -0.12], [c, 0.2], [0.74, 0.32], [1, 0.1]),
      key([0, 0], [c * 0.6, 0.5], [c, -0.1], [0.74, -0.5], [1, 0]),
      -0.05,
    ],
    [HEAD]: [0.22, 0, 0],
    [L_SHOULDER]: [
      key([0, 0], [c * 0.6, -0.6], [c, -0.1], [0.74, 0.5], [1, 0]),
      0,
      key([0, 0.3], [c * 0.6, 1.25], [c, 0.8], [1, 0.3]),
    ],
    [R_SHOULDER]: [key([0, 0], [c * 0.6, 0.35], [c, 0.55], [0.74, -0.5], [1, 0]), 0, -0.55],
    [L_ELBOW]: [-0.35, 0, 0],
    [R_ELBOW]: [-0.55, 0, 0],
  });
}

function celebrating(clock: number): Pose {
  const beat = sin(clock * 7);
  return make({
    [CHEST]: [-0.16, 0, 0],
    [HEAD]: [-0.22, 0, 0],
    [L_SHOULDER]: [-0.25, 0, 2.55 + beat * 0.08],
    [R_SHOULDER]: [-0.25, 0, -2.55 + beat * 0.08],
    [L_ELBOW]: [-0.3, 0, 0],
    [R_ELBOW]: [-0.3, 0, 0],
    [L_HIP]: [-0.12, 0, 0.12],
    [R_HIP]: [-0.12, 0, -0.12],
    [L_KNEE]: [0.22 + beat * 0.06, 0, 0],
    [R_KNEE]: [0.22 + beat * 0.06, 0, 0],
    [L_ANKLE]: [-0.1, 0, -0.1],
    [R_ANKLE]: [-0.1, 0, 0.1],
  });
}

/** Push off, stretch in the air, land on the side. */
function diving(t: number, side: number, height: number, reach: number, start: Pose): Pose {
  const stretched = make({
    [HIPS]: [0.1, 0, -side * 1.35],
    [CHEST]: [-0.08, 0, -side * 0.12],
    [HEAD]: [0, 0, side * 0.35],
    [L_SHOULDER]: [-0.25, 0, 2.75],
    [R_SHOULDER]: [-0.25, 0, -2.75],
    [L_ELBOW]: [-0.15, 0, 0],
    [R_ELBOW]: [-0.15, 0, 0],
    [L_HIP]: [side > 0 ? -0.1 : -0.6, 0, 0.12],
    [R_HIP]: [side > 0 ? -0.6 : -0.1, 0, -0.12],
    [L_KNEE]: [side > 0 ? 0.25 : 0.9, 0, 0],
    [R_KNEE]: [side > 0 ? 0.9 : 0.25, 0, 0],
    [L_ANKLE]: [0.5, 0, 0],
    [R_ANKLE]: [0.5, 0, 0],
  });
  // Airborne for the first half, on the grass afterwards.
  const air = min(t / 0.5, 1);
  const p = plant(blend(start, stretched, smooth(t / 0.28)));
  const ground = 0.17 - STANDING_HIPS;
  const top = clamp(height, 0.5, 1.7) - STANDING_HIPS - 0.25;
  const arc = (1 - air) * p.shift[1] + air * ground + 4 * air * (1 - air) * max(top + 0.35, 0.15);
  return { angles: p.angles, shift: [side * reach * (1 - (1 - air) ** 1.6), arc, 0] };
}

const euler = ([x, y, z]: V3): Quat => multiply(multiply(spin(y, [0, 1, 0]), spin(x, [1, 0, 0])), spin(z, [0, 0, 1]));

/** Height of the lowest point of each foot over the hips' resting place. */
function lowestFoot({ angles }: Pose): number {
  const hips = euler(angles[HIPS]);
  const foot = (hip: number, knee: number, ankle: number) => {
    const a = multiply(hips, euler(angles[hip]));
    const b = multiply(a, euler(angles[knee]));
    const c = multiply(b, euler(angles[ankle]));
    const at = add(add(rotate(hips, JOINTS[hip].at), rotate(a, JOINTS[knee].at)), rotate(b, JOINTS[ankle].at))[1];
    return at + min(rotate(c, [0, -SOLE, -0.05])[1], rotate(c, [0, -SOLE, 0.15])[1]);
  };
  return min(foot(L_HIP, L_KNEE, L_ANKLE), foot(R_HIP, R_KNEE, R_ANKLE));
}

/** Lowers or lifts the hips so that the lower foot stands on the grass. */
function plant(p: Pose): Pose {
  return { angles: p.angles, shift: [p.shift[0], -lowestFoot(p) - STANDING_HIPS, p.shift[2]] };
}

function blend(a: Pose, b: Pose, share: number): Pose {
  if (share <= 0) return a;
  if (share >= 1) return b;
  const between = (p: V3, q: V3): V3 => [p[0] + (q[0] - p[0]) * share, p[1] + (q[1] - p[1]) * share, p[2] + (q[2] - p[2]) * share];
  return { angles: a.angles.map((angle, j) => between(angle, b.angles[j])), shift: between(a.shift, b.shift) };
}
