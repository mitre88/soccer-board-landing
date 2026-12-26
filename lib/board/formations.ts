// The 11-a-side presets of SoccerBoard Tactics AI, with the positions the app uses.
// Plain TypeScript with no imports from the site, so `scripts/check.mjs` can load it in Node.

export type Role = "GK" | "DEF" | "MID" | "FWD";
export type Side = "home" | "away";

/** A point on the field. x runs across the pitch (0 to 1), y along it (0 = home goal line, 1 = away goal line). */
export type Point = readonly [number, number];

export interface Slot {
  role: Role;
  point: Point;
}

export const FORMATIONS = ["4-4-2", "4-3-3", "3-5-2", "4-2-3-1", "5-3-2", "3-4-3"] as const;
export type FormationName = (typeof FORMATIONS)[number];

export const PLAYERS = 11;

type Raw = readonly [Role, number, number];

// For one team: y = 0 is its own goal line and y = 1 the opponent's.
const RAW: Record<FormationName, readonly Raw[]> = {
  "4-4-2": [
    ["GK", 0.5, 0.05],
    ["DEF", 0.15, 0.18], ["DEF", 0.38, 0.18], ["DEF", 0.62, 0.18], ["DEF", 0.85, 0.18],
    ["MID", 0.15, 0.42], ["MID", 0.38, 0.42], ["MID", 0.62, 0.42], ["MID", 0.85, 0.42],
    ["FWD", 0.33, 0.72], ["FWD", 0.67, 0.72],
  ],
  "4-3-3": [
    ["GK", 0.5, 0.05],
    ["DEF", 0.15, 0.18], ["DEF", 0.38, 0.18], ["DEF", 0.62, 0.18], ["DEF", 0.85, 0.18],
    ["MID", 0.25, 0.45], ["MID", 0.5, 0.45], ["MID", 0.75, 0.45],
    ["FWD", 0.18, 0.75], ["FWD", 0.5, 0.75], ["FWD", 0.82, 0.75],
  ],
  "3-5-2": [
    ["GK", 0.5, 0.05],
    ["DEF", 0.25, 0.18], ["DEF", 0.5, 0.18], ["DEF", 0.75, 0.18],
    ["MID", 0.1, 0.42], ["MID", 0.3, 0.42], ["MID", 0.5, 0.42], ["MID", 0.7, 0.42], ["MID", 0.9, 0.42],
    ["FWD", 0.33, 0.73], ["FWD", 0.67, 0.73],
  ],
  "4-2-3-1": [
    ["GK", 0.5, 0.05],
    ["DEF", 0.15, 0.18], ["DEF", 0.38, 0.18], ["DEF", 0.62, 0.18], ["DEF", 0.85, 0.18],
    ["MID", 0.33, 0.35], ["MID", 0.67, 0.35],
    ["MID", 0.18, 0.55], ["MID", 0.5, 0.55], ["MID", 0.82, 0.55],
    ["FWD", 0.5, 0.78],
  ],
  "5-3-2": [
    ["GK", 0.5, 0.05],
    ["DEF", 0.08, 0.2], ["DEF", 0.28, 0.2], ["DEF", 0.5, 0.2], ["DEF", 0.72, 0.2], ["DEF", 0.92, 0.2],
    ["MID", 0.25, 0.48], ["MID", 0.5, 0.48], ["MID", 0.75, 0.48],
    ["FWD", 0.33, 0.73], ["FWD", 0.67, 0.73],
  ],
  "3-4-3": [
    ["GK", 0.5, 0.05],
    ["DEF", 0.25, 0.18], ["DEF", 0.5, 0.18], ["DEF", 0.75, 0.18],
    ["MID", 0.15, 0.43], ["MID", 0.38, 0.43], ["MID", 0.62, 0.43], ["MID", 0.85, 0.43],
    ["FWD", 0.18, 0.73], ["FWD", 0.5, 0.73], ["FWD", 0.82, 0.73],
  ],
};

export const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

export function isFormation(name: unknown): name is FormationName {
  return typeof name === "string" && (FORMATIONS as readonly string[]).includes(name);
}

/** The eleven slots of a formation on the shared field: home keeps its own half, away the other one. */
export function lineup(formation: FormationName, side: Side): Slot[] {
  return RAW[formation].map(([role, x, y]) => ({
    role,
    point: [round4(x), round4(side === "home" ? y * 0.48 + 0.02 : (1 - y) * 0.48 + 0.5)] as const,
  }));
}

export function roles(formation: FormationName): Role[] {
  return RAW[formation].map(([role]) => role);
}
