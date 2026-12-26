// Players waiting on the 3D pitch: a new formation or a moved token gives them a new spot, and they run there.

import { clamp, turnTo } from "./math.ts";
import type { V2, V3 } from "./math.ts";
import { strideLength } from "./pose.ts";
import type { PlayerState } from "./timeline.ts";

interface Runner {
  at: V2;
  velocity: V2;
  facing: number;
  stride: number;
}

export class Squad {
  private runners: Runner[] = [];

  /** Everybody continues from where a play left them. */
  enter(players: PlayerState[]): void {
    this.runners = players.map((p) => ({ at: p.at, velocity: [0, 0], facing: p.facing, stride: p.stride }));
  }

  /** Moves everybody `seconds` ahead towards their spots. The player in the visitor's hand goes along with it. */
  advance(seconds: number, targets: V2[], ball: V3, held: number | null): PlayerState[] {
    const dt = clamp(seconds, 0, 0.1);
    return targets.map((target, k) => {
      const r = (this.runners[k] ??= { at: target, velocity: [0, 0], facing: k < targets.length / 2 ? 0 : Math.PI, stride: k * 1.7 });
      const gx = target[0] - r.at[0], gz = target[1] - r.at[1];
      const gap = Math.hypot(gx, gz);
      if (k === held) {
        r.at = target;
        r.velocity = [0, 0];
      } else {
        // Slow down in time to stop on the spot, and never sprint like a car.
        const pace = gap > 0.02 ? Math.min(Math.sqrt(10 * gap), 8.5, gap / 0.12) / gap : 0;
        const cx = gx * pace - r.velocity[0], cz = gz * pace - r.velocity[1];
        const share = Math.min(1, (12 * dt) / Math.max(Math.hypot(cx, cz), 1e-9));
        r.velocity = [r.velocity[0] + cx * share, r.velocity[1] + cz * share];
        r.at = [r.at[0] + r.velocity[0] * dt, r.at[1] + r.velocity[1] * dt];
      }
      const speed = Math.hypot(...r.velocity);
      const bx = ball[0] - r.at[0], bz = ball[2] - r.at[1];
      let look = bx * bx + bz * bz > 0.1 ? Math.atan2(bx, bz) : r.facing;
      if (speed > 0.8) look = Math.atan2(r.velocity[0], r.velocity[1]);
      r.facing += turnTo(r.facing, look) * (1 - Math.exp(-8 * dt));
      r.stride += ((speed * dt) / strideLength(speed)) * 2 * Math.PI;
      return { at: r.at, speed, facing: r.facing, stride: r.stride, action: null };
    });
  }
}
