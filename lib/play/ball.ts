// Flight, bounce, roll, goal frame and net for one ball. The same physics as the app
// (SoccerBoard/Core/Play/BallPhysics.swift), in metres and seconds.

import { PITCH, add, clamp, cross, dot, scale, size, sub, unit } from "./math.ts";
import type { V3 } from "./math.ts";

export const RADIUS = 0.11;
export const STEP = 1 / 240;
const GRAVITY = 9.81;
const ROLLING = 1.1;
const RESTITUTION = 0.6;
const FRICTION = 0.6;
const POST = 0.06;

export interface Ball {
  at: V3;
  velocity: V3;
  /** Angular velocity in rad/s. */
  spin: V3;
}

export interface Strike {
  launch: Ball;
  /** Seconds until the ball reaches its target. */
  flight: number;
}

const still = (at: V3): Ball => ({ at, velocity: [0, 0, 0], spin: [0, 0, 0] });

export function advance(ball: Ball, dt = STEP): Ball {
  let { at, velocity, spin } = ball;
  if (at[1] <= RADIUS + 1e-4 && Math.abs(velocity[1]) < 0.35) {
    // Rolling without slipping, slowed by the grass and a little by the air.
    at = [at[0], RADIUS, at[2]];
    velocity = [velocity[0], 0, velocity[2]];
    const speed = size(velocity);
    const drop = (ROLLING + 0.013 * speed * speed) * dt;
    velocity = speed > drop ? scale(velocity, (speed - drop) / speed) : [0, 0, 0];
    spin = [velocity[2] / RADIUS, 0, -velocity[0] / RADIUS];
  } else {
    // Drag and Magnus force: ½ρA/m = 0.053 for a match ball.
    const speed = size(velocity);
    let force = add([0, -GRAVITY, 0], scale(velocity, -0.053 * 0.22 * speed));
    if (speed > 0.5 && size(spin) > 0.1) {
      const ratio = Math.min((size(spin) * RADIUS) / speed, 0.35);
      force = add(force, scale(unit(cross(spin, velocity)), 0.053 * ratio * speed * speed));
    }
    velocity = add(velocity, scale(force, dt));
    spin = scale(spin, 1 - 0.15 * dt);
  }
  const next: Ball = { at: add(at, scale(velocity, dt)), velocity, spin };
  return goals(bounceOnGrass(next), at);
}

function bounceOnGrass(ball: Ball): Ball {
  if (ball.at[1] >= RADIUS || ball.velocity[1] >= 0) return ball;
  const impact = -ball.velocity[1];
  const at: V3 = [ball.at[0], RADIUS, ball.at[2]];
  let velocity: V3 = [ball.velocity[0], impact > 0.6 ? impact * RESTITUTION : 0, ball.velocity[2]];
  // Friction turns sliding into rolling (a hollow sphere keeps 3/5 of the slip).
  const slip: V3 = [velocity[0] + ball.spin[2] * RADIUS, 0, velocity[2] - ball.spin[0] * RADIUS];
  const speed = size(slip);
  if (speed < 1e-6) return { ...ball, at, velocity };
  const push = scale(slip, -Math.min(FRICTION * (1 + RESTITUTION) * impact, speed * 0.4) / speed);
  velocity = add(velocity, push);
  const spin = add(ball.spin, scale(cross([0, -RADIUS, 0], push), 1.5 / (RADIUS * RADIUS)));
  return { at, velocity, spin };
}

/** The net falls back from the crossbar in a straight slope. */
export function netDepth(height: number): number {
  const top = PITCH.netDepth * 0.42;
  return top + (PITCH.netDepth - top) * clamp(1 - height / PITCH.goalHeight, 0, 1);
}

function goals(ball: Ball, from: V3): Ball {
  const line = PITCH.length / 2;
  const end = ball.at[2] >= 0 ? 1 : -1;
  if (ball.at[2] * end - line < -0.6) return ball;
  const half = PITCH.goalWidth / 2;
  const z = end * (line + POST);
  const bar = PITCH.goalHeight + POST;
  let next = ball;
  for (const x of [-(half + POST), half + POST]) next = post(next, [x, 0, z], [x, bar, z]);
  next = post(next, [-(half + POST), bar, z], [half + POST, bar, z]);

  // The net only holds what came in through the mouth.
  let [x, y, depth] = next.at;
  let [vx, vy, vz] = next.velocity;
  let spin = next.spin;
  const out = depth * end - line;
  const inside = Math.abs(x) < half + 0.3 && y < PITCH.goalHeight + 0.3;
  if (out <= 0 || !inside || !(from[2] * end - line > 0 || Math.abs(from[0]) < half)) return next;
  const back = netDepth(y) - RADIUS;
  if (out > back) {
    depth = end * (line + Math.max(back, 0));
    if (vz * end > 0) {
      // A slack net swallows the shot; only a little of it comes back.
      [vx, vy, vz] = [vx * 0.25, vy * 0.35, -end * Math.min(Math.abs(vz) * 0.06, 0.3)];
      spin = scale(spin, 0.2);
    }
  }
  if (out > RADIUS && Math.abs(vz) < 1.5) {
    vx *= 1 - 3 * STEP;
    vz *= 1 - 3 * STEP;
  }
  if (Math.abs(x) > half - RADIUS && out > POST) {
    x = clamp(x, -(half - RADIUS), half - RADIUS);
    vx *= -0.08;
  }
  return { at: [x, y, depth], velocity: [vx, vy, vz], spin };
}

/** A post or the crossbar: a capsule from `a` to `b`. */
function post(ball: Ball, a: V3, b: V3): Ball {
  const axis = sub(b, a);
  const t = clamp(dot(sub(ball.at, a), axis) / dot(axis, axis), 0, 1);
  const offset = sub(ball.at, add(a, scale(axis, t)));
  const distance = size(offset);
  const reach = POST + RADIUS;
  if (distance >= reach || distance < 1e-6) return ball;
  const normal = scale(offset, 1 / distance);
  const into = dot(ball.velocity, normal);
  return {
    at: add(ball.at, scale(normal, reach - distance)),
    velocity: into < 0 ? sub(ball.velocity, scale(normal, into * 1.7)) : ball.velocity,
    spin: ball.spin,
  };
}

/** Whether the whole ball is over the line, between the posts and under the bar. */
export const isGoal = ([x, y, z]: V3): boolean =>
  Math.abs(z) > PITCH.length / 2 + RADIUS && Math.abs(x) < PITCH.goalWidth / 2 && y < PITCH.goalHeight;

// ---------------------------------------------------------------- aiming

/** Speed at which a pass along the ground reaches its target. */
const arrivalPace = (distance: number): number => Math.min(4.4 + distance * 0.09, 7);

/** Roughly how long a pass along the ground rolls. */
export function rollingTime(distance: number): number {
  const arrival = arrivalPace(distance);
  return (2 * distance) / (arrival + Math.sqrt(arrival * arrival + 2 * (ROLLING + 0.8) * distance));
}

const flat = (from: V3, to: V3): V3 => [to[0] - from[0], 0, to[2] - from[2]];

/** A ball along the ground that arrives with a playable pace. */
export function groundPass(from: V3, to: V3): Strike {
  const distance = size(flat(from, to));
  if (distance < 0.05) return { launch: still(from), flight: 0.1 };
  const direction = unit(flat(from, to));
  let low = 1, high = 45;
  let best: Strike = { launch: still(from), flight: 1 };
  for (let i = 0; i < 18; i++) {
    const speed = (low + high) / 2;
    const launch: Ball = { at: [from[0], RADIUS, from[2]], velocity: scale(direction, speed), spin: [0, 0, 0] };
    let ball = launch, time = 0;
    const travelled = () => dot(sub(ball.at, from), direction);
    while (travelled() < distance && size(ball.velocity) > 0.2 && time < 12) {
      ball = advance(ball);
      time += STEP;
    }
    if (travelled() >= distance && size(ball.velocity) >= arrivalPace(distance)) {
      best = { launch, flight: time };
      high = speed;
    } else low = speed;
  }
  return best;
}

/** A lifted ball that first comes down at the target. */
export function loftedPass(from: V3, to: V3): Strike {
  const distance = size(flat(from, to));
  if (distance <= 4) return groundPass(from, to);
  const direction = unit(flat(from, to));
  const angle = ((distance > 35 ? 33 : 38) * Math.PI) / 180;
  const backspin = scale(cross([0, 1, 0], direction), -18);
  let low = 3, high = 60;
  let best: Strike = { launch: still(from), flight: 1 };
  for (let i = 0; i < 20; i++) {
    const speed = (low + high) / 2;
    const launch: Ball = { at: from, velocity: add(scale(direction, speed * Math.cos(angle)), [0, speed * Math.sin(angle), 0]), spin: backspin };
    let ball = launch, time = 0;
    do {
      ball = advance(ball);
      time += STEP;
    } while (time < 8 && !(ball.velocity[1] < 0 && ball.at[1] < 0.35));
    best = { launch, flight: time };
    if (dot(sub(ball.at, from), direction) < distance) low = speed;
    else high = speed;
  }
  return best;
}

/** A shot that crosses the goal line at `target`, bending around its straight line. */
export function shot(from: V3, target: V3): Strike {
  const end = target[2] >= 0 ? 1 : -1;
  const distance = size(sub(target, from));
  const speed = clamp(15 + distance * 0.55, 17, 29);
  const curl = distance > 14 ? (target[0] >= from[0] ? -1 : 1) * end * 28 : 0;
  let aim = target;
  let best: Strike = { launch: still(from), flight: distance / speed };
  for (let i = 0; i < 12; i++) {
    const launch: Ball = { at: from, velocity: scale(unit(sub(aim, from)), speed), spin: [0, curl, 0] };
    let ball = launch, time = 0;
    while (ball.at[2] * end < target[2] * end && time < 6 && ball.velocity[2] * end > 0.5) {
      ball = advance(ball);
      time += STEP;
    }
    best = { launch, flight: time };
    const miss = sub(target, ball.at);
    if (Math.abs(miss[0]) < 0.03 && Math.abs(miss[1]) < 0.03) break;
    aim = [aim[0] + miss[0] * 0.9, Math.max(aim[1] + miss[1] * 0.8, RADIUS), aim[2]];
  }
  return best;
}
