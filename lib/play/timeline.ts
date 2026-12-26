// Turns the steps of a play into motion: runs, dribbles, passes, shots and dives.
// The same rules as the app (SoccerBoard/Core/Play/PlayTimeline.swift).
//
// Players are numbered 0 to 21: the home eleven, then the away one. The goalkeepers are 0 and 11.

import { PLAYERS } from "../board/formations.ts";
import type { Point } from "../board/formations.ts";
import { holder, inGoal, parseToken } from "../board/state.ts";
import type { Frame } from "../board/state.ts";
import { RADIUS, STEP, advance, groundPass, isGoal, loftedPass, rollingTime, shot } from "./ball.ts";
import type { Strike } from "./ball.ts";
import { IDENTITY, PITCH, clamp, cross, mix, multiply, size, smooth, spin, sub, toMetres, turnTo } from "./math.ts";
import type { Quat, V2, V3 } from "./math.ts";
import { CONTACT, KICK_LENGTH, strideLength } from "./pose.ts";
import type { Action } from "./pose.ts";

export interface PlayerState {
  /** Metres from the centre spot: x across the pitch, z along it. */
  at: V2;
  speed: number;
  /** Radians around the vertical axis; 0 looks towards the away goal. */
  facing: number;
  /** Stride phase, driven by the distance covered so that feet do not slide. */
  stride: number;
  action: Action | null;
}

export interface Moment {
  players: PlayerState[];
  ball: V3;
  turn: Quat;
}

const RATE = 60;
const DIVE_LENGTH = 1.5;
const LOFTED_FROM = 26;

const far = (a: V2, b: V2): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
const isHome = (k: number): boolean => k < PLAYERS;
const isKeeper = (k: number): boolean => k % PLAYERS === 0;

/** Where the ball is when a step begins: with a player, in the goal, or on the grass. */
interface Spot {
  holder: number | null;
  goal: V3 | null;
  at: V2;
}

function spotOf(frame: Frame): Spot {
  const at = toMetres(frame.ball);
  const id = holder(frame);
  const player = id ? parseToken(id) : null;
  if (player) {
    const k = player.index + (player.side === "home" ? 0 : PLAYERS);
    return { holder: k, goal: null, at: toMetres(frame[player.side][player.index]) };
  }
  if (!inGoal(frame.ball)) return { holder: null, goal: null, at };
  const reach = PITCH.goalWidth / 2 - 0.35;
  const goal: V3 = [clamp(at[0], -reach, reach), 1, (frame.ball[1] < 0.5 ? -1 : 1) * (PITCH.length / 2 + 0.15)];
  return { holder: null, goal, at };
}

const sameSpot = (a: Spot, b: Spot): boolean =>
  a.holder !== null || b.holder !== null ? a.holder === b.holder : far(a.at, b.at) < 0.05;

interface Track {
  at: V2[];
  speed: number[];
  facing: number[];
  stride: number[];
}

/** A play sampled 60 times a second. Building it runs the ball physics once; reading a moment is cheap. */
export class Timeline {
  readonly duration: number;
  /** When each step begins. */
  readonly times: number[];
  /** When the ball crosses the line, if it does. */
  readonly goalTime: number | null = null;

  private tracks: Track[];
  private ball: V3[] = [];
  private turns: Quat[] = [];
  private kicks: { player: number; time: number }[] = [];
  private dive: { player: number; time: number; side: number; height: number; reach: number } | null = null;
  private scorer: number | null = null;

  constructor(steps: Frame[]) {
    const spots = Array.from({ length: PLAYERS * 2 }, (_, k) =>
      steps.map((step) => toMetres((isHome(k) ? step.home : step.away)[k % PLAYERS] as Point)),
    );
    const balls = steps.map(spotOf);

    // 1. How long each step takes: the longest run or the ball, whichever needs more.
    const times = [0];
    for (let i = 1; i < steps.length; i++) {
      let need = 1.2;
      for (const path of spots) need = Math.max(need, far(path[i], path[i - 1]) / 6.2 + 0.45);
      if (!sameSpot(balls[i], balls[i - 1])) {
        const travel = far(balls[i].at, balls[i - 1].at);
        const flight = balls[i].goal ? travel / 18 : travel > LOFTED_FROM ? 0.42 * Math.sqrt(travel) : rollingTime(travel);
        need = Math.max(need, flight + 0.8);
      }
      times.push(times[i - 1] + Math.min(need, 9));
    }
    this.times = times;

    // 2. Smooth runs through the spots.
    const shoots = steps.length > 1 && balls[steps.length - 1].goal !== null;
    const count = Math.ceil((times[times.length - 1] + (shoots ? 2.6 : 0.8)) * RATE) + 1;
    this.duration = (count - 1) / RATE;
    const paths = spots.map((path) => {
      const tangents = tangentsOf(path, times);
      return Array.from({ length: count }, (_, i) => hermite(path, tangents, times, i / RATE));
    });

    // 3. The ball, one step after another.
    const { ball, turns } = this;
    const headings = new Map<number, V2>();

    /** The ball at a player's feet, ahead of the run and pushed on with each touch. */
    const atFeet = (k: number, i: number): V3 => {
      const now = paths[k][i], next = paths[k][Math.min(i + 1, count - 1)];
      const vx = (next[0] - now[0]) * RATE, vz = (next[1] - now[1]) * RATE;
      const speed = Math.hypot(vx, vz);
      let heading = headings.get(k) ?? ([0, isHome(k) ? 1 : -1] as V2);
      if (speed > 0.4) {
        const x = heading[0] * 0.85 + (vx / speed) * 0.15, z = heading[1] * 0.85 + (vz / speed) * 0.15;
        const n = Math.hypot(x, z);
        heading = n > 1e-6 ? [x / n, z / n] : [vx / speed, vz / speed];
      }
      headings.set(k, heading);
      const touch = speed > 1 ? 0.5 + 0.5 * Math.sin((i / RATE) * Math.PI * 2 * 1.7) : 0;
      const ahead = 0.34 + Math.min(speed, 7) * (0.03 + 0.055 * touch);
      // Slightly to the right, where the kicking foot is.
      return [now[0] + heading[0] * ahead - heading[1] * 0.1, RADIUS, now[1] + heading[1] * ahead + heading[0] * 0.1];
    };
    const rollTo = (p: V3) => {
      const last = ball[ball.length - 1];
      let turn = turns[turns.length - 1] ?? IDENTITY;
      if (last) {
        const move: V3 = [p[0] - last[0], 0, p[2] - last[2]];
        turn = multiply(spin(size(move) / RADIUS, cross([0, 1, 0], move)), turn);
      }
      ball.push(p);
      turns.push(turn);
    };
    /** Brings the ball from wherever it is to a player's feet in a quarter of a second, then follows them. */
    const settle = (k: number, end: number) => {
      const first = ball.length;
      if (!first || first >= end) return;
      const gap = sub(ball[first - 1], atFeet(k, first - 1));
      while (ball.length < end) {
        const left = 1 - smooth((ball.length - first + 1) / (RATE * 0.25));
        const p = atFeet(k, ball.length);
        rollTo([p[0] + gap[0] * left, Math.max(p[1] + gap[1] * left, RADIUS), p[2] + gap[2] * left]);
      }
    };

    let rest = balls[0].at;
    const wait = (k: number | null) => rollTo(k !== null ? atFeet(k, ball.length) : [rest[0], RADIUS, rest[1]]);
    const stop = () => {
      const last = ball[ball.length - 1];
      if (last) rest = [last[0], last[2]];
    };

    for (let i = 0; i < steps.length; i++) {
      const isLast = i === steps.length - 1;
      const end = isLast ? count : Math.round(times[i + 1] * RATE);
      const owner = balls[i].holder;
      const next = isLast ? null : balls[i + 1];

      // The ball stays: at someone's feet, or on its spot.
      if (!next || sameSpot(next, balls[i])) {
        while (ball.length < end) wait(owner);
        if (owner !== null) stop();
        continue;
      }

      const receiver = next.holder;
      const kicker = owner ?? nearest(rest, paths, ball.length, receiver);
      if (kicker === null && receiver !== null) {
        // A loose ball waits for whoever comes to collect it.
        while (ball.length < end && far(paths[receiver][ball.length], rest) >= 0.6) wait(null);
        settle(receiver, end);
        stop();
        continue;
      }

      // Wind up, strike, fly.
      const strikeAt = Math.min(ball.length + Math.floor(KICK_LENGTH * CONTACT * RATE), end - 1);
      if (kicker !== null) this.kicks.push({ player: kicker, time: strikeAt / RATE - KICK_LENGTH * CONTACT });
      while (ball.length <= strikeAt) wait(owner);
      const origin = ball[ball.length - 1];
      const target = next.goal;
      const height = target && size(sub(target, origin)) > 9 ? 1.65 : 0.7;
      let strike: Strike;
      if (target) {
        strike = shot(origin, [target[0], height, target[2]]);
      } else {
        // Aim at where the receiver will be when the ball gets there.
        let aim = next.at;
        for (let tries = 0; ; tries++) {
          const to: V3 = [aim[0], RADIUS, aim[1]];
          strike = size(sub(to, origin)) > LOFTED_FROM ? loftedPass(origin, to) : groundPass(origin, to);
          if (receiver === null || tries === 3) break;
          const path = paths[receiver];
          const there = Math.min(strikeAt + Math.round(strike.flight * RATE), count - 1);
          const before = path[Math.max(there - 1, 0)], now = path[there];
          const speed = far(now, before) * RATE;
          const lead = speed > 0.4 ? 0.5 / (speed / RATE) : 0;
          const met: V2 = [now[0] + (now[0] - before[0]) * lead, now[1] + (now[1] - before[1]) * lead];
          if (far(met, aim) < 0.05) break;
          aim = met;
        }
      }

      let state = strike.launch;
      const arrival = Math.min(strikeAt + Math.round(strike.flight * RATE) + 1, count);
      // A shot plays out until the end; a pass until someone controls it; a ball into space rolls on.
      const until = target ? (i + 1 === steps.length - 1 ? count : end) : receiver !== null ? arrival : Math.max(arrival, end);
      while (ball.length < until) {
        for (let s = 0; s < 1 / RATE / STEP - 1e-6; s++) state = advance(state);
        ball.push(state.at);
        turns.push(multiply(spin(size(state.spin) / RATE, state.spin), turns[turns.length - 1]));
        if (target && this.goalTime === null && isGoal(state.at)) {
          this.goalTime = ball.length / RATE;
          this.scorer = kicker;
        }
      }
      if (target && !this.dive) {
        const keeper = target[2] < 0 ? 0 : PLAYERS;
        const spot = paths[keeper][strikeAt];
        const gap = target[0] - spot[0];
        if (Math.abs(spots[keeper][i + 1][1] - target[2]) < PITCH.penaltyArea[1] && Math.abs(gap) > 0.5) {
          // Facing the field, the home keeper's left is +x and the away keeper's is −x.
          const left = target[2] < 0 ? 1 : -1;
          this.dive = {
            player: keeper,
            time: strikeAt / RATE + Math.max(strike.flight - 0.62, 0.12),
            side: gap >= 0 ? left : -left,
            height,
            // Full stretch, and still a hand short of the ball.
            reach: clamp(Math.abs(gap) - 1.45, 0.25, 1.75),
          };
        }
      }
      if (receiver !== null) settle(receiver, end);
      stop();
    }
    ball.length = turns.length = Math.min(ball.length, count);

    // 4. Speed, stride and where each body looks.
    this.tracks = paths.map((path, k) => trackOf(k, path, ball));
  }

  at(time: number): Moment {
    const exact = clamp(time, 0, this.duration) * RATE;
    const i = Math.min(Math.floor(exact), this.ball.length - 1), j = Math.min(i + 1, this.ball.length - 1);
    const f = exact - i;
    const a = this.ball[i], b = this.ball[j];
    return {
      players: this.tracks.map((t, k) => ({
        at: [mix(t.at[i][0], t.at[j][0], f), mix(t.at[i][1], t.at[j][1], f)],
        speed: mix(t.speed[i], t.speed[j], f),
        facing: t.facing[i] + turnTo(t.facing[i], t.facing[j]) * f,
        stride: mix(t.stride[i], t.stride[j], f),
        action: this.action(k, clamp(time, 0, this.duration)),
      })),
      ball: [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)],
      turn: this.turns[i],
    };
  }

  /** The step being played at `time`. */
  stepAt(time: number): number {
    let step = 0;
    this.times.forEach((start, i) => {
      if (start <= time + 1e-6) step = i;
    });
    return step;
  }

  private action(k: number, time: number): Action | null {
    const kick = this.kicks.findLast((c) => c.player === k && time >= c.time && time <= c.time + KICK_LENGTH);
    if (kick) return { kind: "kick", progress: (time - kick.time) / KICK_LENGTH };
    const { dive, goalTime } = this;
    if (dive && dive.player === k && time >= dive.time) {
      return { kind: "dive", progress: Math.min((time - dive.time) / DIVE_LENGTH, 1), side: dive.side, height: dive.height, reach: dive.reach };
    }
    if (goalTime !== null && this.scorer === k && time > goalTime + 0.25) {
      return { kind: "celebrate", progress: Math.min((time - goalTime - 0.25) / 0.5, 1) };
    }
    return null;
  }
}

/** Whoever stands within reach of a loose ball and could kick it. */
function nearest(p: V2, paths: V2[][], sample: number, except: number | null): number | null {
  let best: number | null = null;
  let reach = 2.5;
  paths.forEach((path, k) => {
    const distance = far(path[Math.min(sample, path.length - 1)], p);
    if (k !== except && !(isKeeper(k) && except === null) && distance < reach) {
      reach = distance;
      best = k;
    }
  });
  return best;
}

/** Velocities at each spot. A player who turns back stops there, and none overshoots a spot. */
function tangentsOf(path: V2[], times: number[]): V2[] {
  return path.map((_, k): V2 => {
    if (k === 0 || k === path.length - 1) return [0, 0];
    const h0 = times[k] - times[k - 1], h1 = times[k + 1] - times[k];
    const before: V2 = [(path[k][0] - path[k - 1][0]) / h0, (path[k][1] - path[k - 1][1]) / h0];
    const after: V2 = [(path[k + 1][0] - path[k][0]) / h1, (path[k + 1][1] - path[k][1]) / h1];
    const a = Math.hypot(...before), b = Math.hypot(...after);
    if (a <= 0.05 || b <= 0.05 || before[0] * after[0] + before[1] * after[1] <= 0) return [0, 0];
    const mean: V2 = [(before[0] + after[0]) / 2, (before[1] + after[1]) / 2];
    const share = Math.min(1, (1.5 * Math.min(a, b)) / Math.hypot(...mean));
    return [mean[0] * share, mean[1] * share];
  });
}

function hermite(path: V2[], tangents: V2[], times: number[], time: number): V2 {
  const last = path.length - 1;
  if (last < 1 || time >= times[last]) return path[last];
  let k = 0;
  while (times[k + 1] <= time) k++;
  const h = times[k + 1] - times[k], u = (time - times[k]) / h, u2 = u * u, u3 = u2 * u;
  const value = (axis: 0 | 1) =>
    path[k][axis] * (2 * u3 - 3 * u2 + 1) + path[k + 1][axis] * (-2 * u3 + 3 * u2) +
    tangents[k][axis] * (u3 - 2 * u2 + u) * h + tangents[k + 1][axis] * (u3 - u2) * h;
  return [value(0), value(1)];
}

function trackOf(k: number, path: V2[], ball: V3[]): Track {
  const track: Track = { at: path, speed: [], facing: [], stride: [] };
  // Different players start on different feet.
  let stride = ((k * 137) % 360) * (Math.PI / 180);
  let facing = 0;
  for (let i = 0; i < path.length; i++) {
    const next = path[Math.min(i + 1, path.length - 1)], last = path[Math.max(i - 1, 0)];
    const vx = ((next[0] - last[0]) * RATE) / 2, vz = ((next[1] - last[1]) * RATE) / 2;
    const speed = Math.hypot(vx, vz);
    const bx = ball[i][0] - path[i][0], bz = ball[i][2] - path[i][1];
    const toBall = Math.hypot(bx, bz) > 0.3 ? Math.atan2(bx, bz) : i ? facing : isHome(k) ? 0 : Math.PI;
    const run = Math.atan2(vx, vz);
    // Short shuffles keep the eyes on the ball; real runs turn the body.
    const shuffles = speed < 0.5 || (speed < 2.6 && Math.abs(turnTo(run, toBall)) > 1.9);
    const wanted = shuffles ? toBall : run;
    facing = i === 0 ? wanted : facing + clamp(turnTo(facing, wanted) * 0.16, -7.5 / RATE, 7.5 / RATE);
    const backwards = Math.cos(turnTo(facing, run)) < -0.2;
    stride += (((backwards ? -1 : 1) * speed) / RATE / strideLength(speed)) * 2 * Math.PI;
    track.speed.push(speed);
    track.facing.push(facing);
    track.stride.push(stride);
  }
  return track;
}
