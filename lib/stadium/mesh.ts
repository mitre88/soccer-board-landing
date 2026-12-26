// Triangle meshes as plain arrays: the pitch, its lines, the boards and the stands, in metres.
// The same measures as the app (SoccerBoard/Core/Scene3D/PitchGeometry.swift).

import { INK } from "../board/scene.ts";
import type { Stroke } from "../board/state.ts";
import { PITCH, toMetres } from "../play/math.ts";
import type { V2, V3 } from "../play/math.ts";

export class Mesh {
  readonly positions: number[] = [];
  readonly normals: number[] = [];
  readonly uvs: number[] = [];
  readonly indices: number[] = [];

  vertex([x, y, z]: V3, [nx, ny, nz]: V3 = [0, 1, 0], [u, v]: V2 = [0, 0]): number {
    this.positions.push(x, y, z);
    this.normals.push(nx, ny, nz);
    this.uvs.push(u, v);
    return this.positions.length / 3 - 1;
  }

  /** A flat quad, counterclockwise seen from its front. */
  quad(corners: [V3, V3, V3, V3], uvs: [V2, V2, V2, V2]): this {
    const [a, b, , d] = corners;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const length = Math.hypot(...n) || 1;
    const normal: V3 = [n[0] / length, n[1] / length, n[2] / length];
    const [i] = corners.map((corner, k) => this.vertex(corner, normal, uvs[k]));
    this.indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
    return this;
  }

  /** A rectangle of ground, textured in metres. */
  floor(x0: number, z0: number, x1: number, z1: number, tile = 4): this {
    const uv = (x: number, z: number): V2 => [x / tile, -z / tile];
    return this.quad([[x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0]], [uv(x0, z1), uv(x1, z1), uv(x1, z0), uv(x0, z0)]);
  }

  /** A flat strip along a line on the ground, with mitred corners. */
  ribbon(points: V2[], width: number, height: number): this {
    const path = points.filter((p, i) => i === 0 || Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) > 1e-6);
    if (path.length < 2) return this;
    const last = path.length - 1;
    const closed = path.length > 3 && Math.hypot(path[0][0] - path[last][0], path[0][1] - path[last][1]) < 1e-3;
    const direction = (a: V2, b: V2): V2 => {
      const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[0] - a[0]) / n, (b[1] - a[1]) / n];
    };
    const base = this.positions.length / 3;
    path.forEach((point, i) => {
      const before = i > 0 ? direction(path[i - 1], point) : closed ? direction(path[last - 1], point) : direction(point, path[1]);
      const after = i < last ? direction(point, path[i + 1]) : closed ? direction(path[0], path[1]) : before;
      let along: V2 = [before[0] + after[0], before[1] + after[1]];
      const n = Math.hypot(...along);
      along = n > 1e-6 ? [along[0] / n, along[1] / n] : after;
      const mitre = Math.min(1 / Math.max(along[0] * after[0] + along[1] * after[1], 0.35), 2.5);
      // Open ends reach half a width further, like a painted line.
      const reach = closed ? 0 : i === 0 ? -width / 2 : i === last ? width / 2 : 0;
      const p: V2 = [point[0] + along[0] * reach, point[1] + along[1] * reach];
      const side: V2 = [along[1] * (width / 2) * mitre, -along[0] * (width / 2) * mitre];
      this.vertex([p[0] + side[0], height, p[1] + side[1]]);
      this.vertex([p[0] - side[0], height, p[1] - side[1]]);
    });
    for (let i = 0; i < last; i++) {
      const a = base + i * 2;
      this.indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    return this;
  }

  /** A convex polygon on the ground, facing up whichever way its points run. */
  polygon(points: V2[], height: number): this {
    const base = this.positions.length / 3;
    let area = 0;
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length];
      area += p[0] * q[1] - q[0] * p[1];
      this.vertex([p[0], height, p[1]]);
    });
    for (let i = 1; i < points.length - 1; i++) {
      this.indices.push(base, base + (area < 0 ? i : i + 1), base + (area < 0 ? i + 1 : i));
    }
    return this;
  }
}

const HALF_WIDTH = PITCH.width / 2, HALF_LENGTH = PITCH.length / 2;
/** Free ground between the touchline and the boards. */
const MARGIN = PITCH.apron + 5.5;
export const EDGE_X = HALF_WIDTH + MARGIN, EDGE_Z = HALF_LENGTH + MARGIN;

const arc = (centre: V2, radius: number, from: number, to: number, steps = 48): V2[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const angle = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [centre[0] + radius * Math.cos(angle), centre[1] + radius * Math.sin(angle)];
  });

/** Mowing bands across the pitch; `odd` picks the darker ones. Two more cover the run-off behind the goals. */
export function stripes(odd: boolean): Mesh {
  const mesh = new Mesh();
  const side = HALF_WIDTH + PITCH.apron, band = PITCH.length / PITCH.stripes;
  for (let i = -1; i <= PITCH.stripes; i++) {
    if ((i % 2 !== 0) !== odd) continue;
    const from = i < 0 ? -HALF_LENGTH - PITCH.apron : -HALF_LENGTH + i * band;
    const to = i < 0 ? -HALF_LENGTH : i === PITCH.stripes ? HALF_LENGTH + PITCH.apron : from + band;
    mesh.floor(-side, from, side, to);
  }
  return mesh;
}

/** Grass from the run-off to the stands. */
export const surroundings = (): Mesh => frame(HALF_WIDTH + PITCH.apron, HALF_LENGTH + PITCH.apron, EDGE_X + 6, EDGE_Z + 6);
/** The concourse under and behind the stands. */
export const concourse = (): Mesh => frame(EDGE_X + 6, EDGE_Z + 6, 420, 420);

function frame(x: number, z: number, outX: number, outZ: number): Mesh {
  return new Mesh().floor(-outX, -outZ, outX, -z).floor(-outX, z, outX, outZ).floor(-outX, -z, -x, z).floor(x, -z, outX, z);
}

export function markings(): Mesh {
  const mesh = new Mesh();
  const X = HALF_WIDTH, Z = HALF_LENGTH;
  // Real lines are 12 cm; a touch more keeps them readable from the stands.
  const line = (points: V2[]) => mesh.ribbon(points, PITCH.line * 1.25, 0.018);
  const spot = (z: number) => mesh.polygon(arc([0, z], 0.18, 0, 342, 19), 0.018);
  line([[-X, -Z], [X, -Z], [X, Z], [-X, Z], [-X, -Z]]);
  line([[-X, 0], [X, 0]]);
  line(arc([0, 0], PITCH.centreCircle, 0, 360, 72));
  spot(0);
  for (const end of [-1, 1]) {
    const at = (depth: number) => end * (Z - depth);
    for (const [width, depth] of [PITCH.penaltyArea, PITCH.goalArea]) {
      line([[-width / 2, at(0)], [-width / 2, at(depth)], [width / 2, at(depth)], [width / 2, at(0)]]);
    }
    const reach = (Math.acos((PITCH.penaltyArea[1] - PITCH.penaltyMark) / PITCH.centreCircle) * 180) / Math.PI;
    const facing = end < 0 ? 90 : 270;
    line(arc([0, at(PITCH.penaltyMark)], PITCH.centreCircle, facing - reach, facing + reach));
    spot(at(PITCH.penaltyMark));
  }
  [[-X, -Z, 0], [X, -Z, 90], [X, Z, 180], [-X, Z, 270]].forEach(([x, z, from]) => line(arc([x, z], PITCH.corner, from, from + 90, 12)));
  return mesh;
}

/** The net of a goal that opens towards +z, one texture repeat for each cell. */
export function net(): Mesh {
  const half = PITCH.goalWidth / 2 + 0.06, height = PITCH.goalHeight + 0.06, top = PITCH.netDepth * 0.42, foot = PITCH.netDepth;
  const cell = (a: number, b: number): V2 => [a / 0.12, b / 0.12];
  const slope = Math.hypot(height, foot - top);
  const mesh = new Mesh()
    .quad([[-half, height, 0], [half, height, 0], [half, height, -top], [-half, height, -top]], [cell(0, 0), cell(2 * half, 0), cell(2 * half, top), cell(0, top)])
    .quad([[-half, 0, -foot], [half, 0, -foot], [half, height, -top], [-half, height, -top]], [cell(0, 0), cell(2 * half, 0), cell(2 * half, slope), cell(0, slope)]);
  for (const x of [-half, half]) {
    mesh.quad([[x, 0, 0], [x, 0, -foot], [x, height, -top], [x, height, 0]], [cell(0, 0), cell(foot, 0), cell(top, height), cell(0, height)]);
  }
  return mesh;
}

/** Advertising boards around the pitch, open at the corners. One repeat every 8 m. */
export function boards(): Mesh {
  const mesh = new Mesh();
  const x = EDGE_X, z = EDGE_Z, gap = 2.5;
  const walls: [V2, V2][] = [
    [[-x + gap, -z], [x - gap, -z]],
    [[x - gap, z], [-x + gap, z]],
    [[-x, z - gap], [-x, -z + gap]],
    [[x, -z + gap], [x, z - gap]],
  ];
  for (const [a, b] of walls) {
    const repeats = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8);
    mesh.quad([[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 0.9, b[1]], [a[0], 0.9, a[1]]], [[0, 0], [repeats, 0], [repeats, 1], [0, 1]]);
  }
  return mesh;
}

export interface Stand {
  crowd: Mesh;
  /** The front wall, the back wall and the roof. */
  shell: Mesh;
  /** Whether the camera stands behind this part, which would then hide the pitch. */
  hides: (eye: V3) => boolean;
}

const RAKE = 27, BASE = 1.5, RISE = 15.5, CORNER = 13;

/** The stadium around the pitch: four sides and four rounded corners, each one hidden on its own. */
export function stands(): Stand[] {
  const x = EDGE_X + 5, z = EDGE_Z + 5;
  const cx = x - CORNER, cz = z - CORNER;
  const parts: Stand[] = [];
  /** Every spot of the front row with the way out from it, and the metres of crowd up to there. */
  type Row = { at: V2; out: V2; along: number };
  const build = (row: Row[]) => {
    const crowd = new Mesh(), shell = new Mesh();
    const p = ({ at, out }: Row, depth: number, y: number): V3 => [at[0] + out[0] * depth, y, at[1] + out[1] * depth];
    const plain: [V2, V2, V2, V2] = [[0, 0], [0, 0], [0, 0], [0, 0]];
    const slope = Math.round(Math.hypot(RAKE, RISE) / 3.2), top = BASE + RISE;
    for (let i = 0; i < row.length - 1; i++) {
      const a = row[i], b = row[i + 1];
      shell.quad([p(a, 0, 0), p(b, 0, 0), p(b, 0, BASE), p(a, 0, BASE)], plain);
      crowd.quad([p(a, 0, BASE), p(b, 0, BASE), p(b, RAKE, top), p(a, RAKE, top)], [[a.along / 12, 0], [b.along / 12, 0], [b.along / 12, slope], [a.along / 12, slope]]);
      // The back wall and a roof that leans over the last rows.
      shell.quad([p(a, RAKE, top), p(b, RAKE, top), p(b, RAKE, top + 6), p(a, RAKE, top + 6)], plain);
      shell.quad([p(a, RAKE - 13, top + 7.4), p(b, RAKE - 13, top + 7.4), p(b, RAKE - 13, top + 8.2), p(a, RAKE - 13, top + 8.2)], plain);
      shell.quad([p(a, RAKE - 13, top + 8.2), p(b, RAKE - 13, top + 8.2), p(b, RAKE + 1, top + 6.4), p(a, RAKE + 1, top + 6.4)], plain);
      shell.quad([p(b, RAKE - 13, top + 7.4), p(a, RAKE - 13, top + 7.4), p(a, RAKE + 1, top + 5.8), p(b, RAKE + 1, top + 5.8)], plain);
    }
    const middle = row[Math.floor(row.length / 2)];
    const { at, out } = row.length > 2 ? middle : { at: row[0].at, out: row[0].out };
    parts.push({ crowd, shell, hides: (eye) => (eye[0] - at[0]) * out[0] + (eye[2] - at[1]) * out[1] > -2 });
  };
  const side = (from: V2, to: V2, out: V2) => build([{ at: from, out, along: 0 }, { at: to, out, along: Math.hypot(to[0] - from[0], to[1] - from[1]) }]);
  side([-cx, -z], [cx, -z], [0, -1]);
  side([cx, z], [-cx, z], [0, 1]);
  side([-x, cz], [-x, -cz], [-1, 0]);
  side([x, -cz], [x, cz], [1, 0]);
  const steps = 8;
  for (const [sx, sz, start] of [[-1, -1, 180], [1, -1, 270], [1, 1, 0], [-1, 1, 90]]) {
    build(
      Array.from({ length: steps + 1 }, (_, i) => {
        const angle = ((start + (90 * i) / steps) * Math.PI) / 180;
        const out: V2 = [Math.cos(angle), Math.sin(angle)];
        // Measured half way up the rake, where the rows are neither at their shortest nor at their longest.
        return { at: [sx * cx + out[0] * CORNER, sz * cz + out[1] * CORNER], out, along: ((CORNER + RAKE / 2) * Math.PI * i) / steps / 2 };
      }),
    );
  }
  return parts;
}

export interface Placement {
  at: V3;
  /** Radians around y; 0 faces +z. */
  turn: number;
}

export const GOALS: Placement[] = [
  { at: [0, 0, -HALF_LENGTH], turn: 0 },
  { at: [0, 0, HALF_LENGTH], turn: Math.PI },
];
const CORNERS: V2[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
export const FLAGS: Placement[] = CORNERS.map(([x, z]) => ({ at: [x * HALF_WIDTH, 0, z * HALF_LENGTH], turn: x < 0 ? 0 : Math.PI }));
export const DUGOUTS: Placement[] = [-11, 11].map((z) => ({ at: [-HALF_WIDTH - PITCH.apron - 2, 0, z], turn: Math.PI / 2 }));
export const FLOODLIGHTS: Placement[] = CORNERS.map(([x, z]) => ({
  at: [x * (EDGE_X + 27), 0, z * (EDGE_Z + 27)],
  turn: Math.atan2(-x * (EDGE_X + 27), -z * (EDGE_Z + 27)),
}));

/** The team ring under a player's feet. */
export const ring = (): Mesh => new Mesh().ribbon(arc([0, 0], 0.54, 0, 360, 40), 0.13, 0.03);

/** A drawing of the board painted on the grass. Later drawings lie a hair higher than earlier ones. */
export function paint(stroke: Stroke, order: number): { mesh: Mesh; color: string } {
  const points = stroke.points.map(toMetres);
  const mesh = new Mesh();
  const height = 0.04 + (order % 20) * 0.004, width = 0.5;
  if (stroke.kind === "free") return { mesh: mesh.ribbon(points, width, height), color: INK[stroke.ink].color };
  const from = points[0], to = points[points.length - 1];
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
  const ux = (to[0] - from[0]) / length, uz = (to[1] - from[1]) / length;
  const head = Math.min(2.3, length * 0.6);
  const neck: V2 = [to[0] - ux * head, to[1] - uz * head];
  mesh.ribbon([from, [neck[0] - ux * width * 0.4, neck[1] - uz * width * 0.4]], width, height);
  mesh.polygon([to, [neck[0] - uz * head * 0.5, neck[1] + ux * head * 0.5], [neck[0] + uz * head * 0.5, neck[1] - ux * head * 0.5]], height);
  return { mesh, color: INK[stroke.ink].color };
}
