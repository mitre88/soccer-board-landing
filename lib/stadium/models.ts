// Reads public/3d/models.bin, written by scripts/models.py, and puts the player and the ball together.

import { BufferAttribute, BufferGeometry } from "three";

interface Entry {
  v: number;
  i: number;
  scale: number;
  p: number;
  n: number;
  x: number;
  uv?: number;
}

export type Models = ReadonlyMap<string, BufferGeometry>;

export function readModels(data: ArrayBuffer): Models {
  const view = new DataView(data);
  if (view.getUint32(0, false) !== 0x53425731) throw new Error("models.bin is not a SoccerBoard pack");
  const length = view.getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 8, length))) as Record<string, Entry>;
  const start = 8 + length;
  const models = new Map<string, BufferGeometry>();
  for (const [name, entry] of Object.entries(head)) {
    const geometry = new BufferGeometry();
    const position = Float32Array.from(new Int16Array(data, start + entry.p, entry.v * 3), (n) => (n / 32767) * entry.scale);
    geometry.setAttribute("position", new BufferAttribute(position, 3));
    geometry.setAttribute("normal", new BufferAttribute(new Int8Array(data, start + entry.n, entry.v * 3), 3, true));
    if (entry.uv !== undefined) geometry.setAttribute("uv", new BufferAttribute(new Uint16Array(data, start + entry.uv, entry.v * 2), 2, true));
    geometry.setIndex(new BufferAttribute(new Uint16Array(data, start + entry.x, entry.i), 1));
    models.set(name, geometry);
  }
  return models;
}

export function model(models: Models, name: string): BufferGeometry {
  const found = models.get(name);
  if (!found) throw new Error(`models.bin has no ${name}`);
  return found;
}

/** The colours of a player, in the order of the cells of the kit texture. */
export const SLOTS = ["shirt", "trim", "shorts", "socks", "skin", "hair", "boots", "white"] as const;
type SlotName = (typeof SLOTS)[number];
type Part = { mesh: string; slot: SlotName; at?: [number, number, number] };

const ARM: Part[] = [{ mesh: "sleeve", slot: "shirt" }, { mesh: "cuff", slot: "trim", at: [0.008, -0.194, 0] }, { mesh: "upper_arm", slot: "skin" }];
const FOREARM: Part[] = [{ mesh: "forearm", slot: "skin" }];
const LEG: Part[] = [{ mesh: "short_leg", slot: "shorts" }, { mesh: "thigh", slot: "skin" }];
const SHIN: Part[] = [{ mesh: "sock", slot: "socks" }, { mesh: "sock_band", slot: "trim" }];
const FOOT: Part[] = [{ mesh: "boot", slot: "boots" }];

/** In the order of JOINTS. The left side is modelled; the right one is its mirror image. */
const FIGURE: { parts: Part[]; mirrored?: true }[] = [
  { parts: [{ mesh: "pelvis", slot: "shorts" }] },
  { parts: [{ mesh: "torso", slot: "shirt" }, { mesh: "collar", slot: "trim" }] },
  { parts: [{ mesh: "head", slot: "skin" }, { mesh: "hair", slot: "hair" }] },
  { parts: ARM },
  { parts: FOREARM },
  { parts: ARM, mirrored: true },
  { parts: FOREARM, mirrored: true },
  { parts: LEG },
  { parts: SHIN },
  { parts: FOOT },
  { parts: LEG, mirrored: true },
  { parts: SHIN, mirrored: true },
  { parts: FOOT, mirrored: true },
];

/** Joins parts into one mesh; each part points at its own colour of the kit texture. */
function join(models: Models, parts: Part[], mirrored = false): BufferGeometry {
  const positions: number[] = [], normals: number[] = [], uvs: number[] = [], indices: number[] = [];
  const flip = mirrored ? -1 : 1;
  for (const { mesh, slot, at = [0, 0, 0] } of parts) {
    const source = model(models, mesh);
    const base = positions.length / 3;
    const p = source.getAttribute("position"), n = source.getAttribute("normal"), index = source.getIndex()!;
    const u = (SLOTS.indexOf(slot) + 0.5) / SLOTS.length;
    for (let i = 0; i < p.count; i++) {
      positions.push((p.getX(i) + at[0]) * flip, p.getY(i) + at[1], p.getZ(i) + at[2]);
      normals.push(n.getX(i) * flip, n.getY(i), n.getZ(i));
      uvs.push(u, 0.5);
    }
    for (let i = 0; i < index.count; i += 3) {
      const [a, b, c] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      indices.push(base + a, base + (mirrored ? c : b), base + (mirrored ? b : c));
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(indices);
  return geometry;
}

/** One mesh for each joint of the player. */
export const figure = (models: Models): BufferGeometry[] => FIGURE.map(({ parts, mirrored }) => join(models, parts, mirrored));

export const ball = (models: Models): BufferGeometry =>
  join(models, [{ mesh: "ball_light", slot: "white" }, { mesh: "ball_core", slot: "boots" }, { mesh: "ball_dark", slot: "boots" }]);
