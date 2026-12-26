// Three plays to start from. Home attacks towards y = 1; x = 1 is its left wing.

import { lineup } from "../board/formations.ts";
import type { FormationName, Point } from "../board/formations.ts";
import { addStep, goToStep, moveToken, still } from "../board/state.ts";
import type { Board, TokenId } from "../board/state.ts";

/** One step: who moves where, and then who has the ball or where it goes. */
type Move = { runs: Partial<Record<TokenId, Point>>; ball: TokenId | Point };

export interface Sample {
  id: string;
  name: string;
  home: FormationName;
  away: FormationName;
  moves: Move[];
}

export const SAMPLES: readonly Sample[] = [
  {
    id: "wing-cross",
    name: "Cross from the wing",
    home: "4-3-3",
    away: "4-4-2",
    moves: [
      {
        runs: {
          "home-0": [0.5, 0.12], "home-1": [0.16, 0.36], "home-2": [0.38, 0.33], "home-3": [0.62, 0.33], "home-4": [0.86, 0.42],
          "home-5": [0.28, 0.52], "home-6": [0.5, 0.45], "home-7": [0.72, 0.55], "home-8": [0.16, 0.7], "home-9": [0.5, 0.72], "home-10": [0.86, 0.68],
          "away-0": [0.5, 0.965], "away-1": [0.17, 0.79], "away-2": [0.39, 0.8], "away-3": [0.61, 0.8], "away-4": [0.83, 0.78],
          "away-5": [0.18, 0.62], "away-6": [0.4, 0.62], "away-7": [0.6, 0.62], "away-8": [0.8, 0.61], "away-9": [0.42, 0.52], "away-10": [0.6, 0.49],
        },
        ball: "home-6",
      },
      { runs: { "home-7": [0.7, 0.6], "home-4": [0.92, 0.56], "away-10": [0.55, 0.47], "away-7": [0.65, 0.63] }, ball: "home-7" },
      {
        runs: { "home-4": [0.95, 0.76], "home-10": [0.78, 0.74], "home-9": [0.54, 0.78], "home-6": [0.52, 0.56], "away-8": [0.85, 0.68], "away-4": [0.84, 0.8], "away-3": [0.64, 0.83] },
        ball: "home-10",
      },
      {
        runs: {
          "home-4": [0.93, 0.92], "home-9": [0.53, 0.88], "home-8": [0.3, 0.87], "home-7": [0.66, 0.78], "home-5": [0.36, 0.72],
          "away-4": [0.86, 0.9], "away-3": [0.62, 0.92], "away-2": [0.44, 0.92], "away-1": [0.27, 0.91], "away-0": [0.54, 0.985], "away-7": [0.6, 0.78], "away-6": [0.45, 0.78],
        },
        ball: "home-4",
      },
      { runs: { "home-9": [0.49, 0.93], "home-8": [0.36, 0.925], "home-6": [0.5, 0.76], "away-2": [0.43, 0.955], "away-3": [0.56, 0.955], "away-0": [0.5, 0.988] }, ball: "home-9" },
      { runs: { "home-8": [0.39, 0.95], "away-1": [0.33, 0.95] }, ball: [0.46, 1] },
    ],
  },
  {
    id: "through-ball",
    name: "Through ball",
    home: "4-2-3-1",
    away: "4-4-2",
    moves: [
      {
        runs: {
          "home-0": [0.5, 0.1], "home-1": [0.14, 0.38], "home-2": [0.38, 0.3], "home-3": [0.62, 0.3], "home-4": [0.86, 0.38],
          "home-5": [0.36, 0.46], "home-6": [0.62, 0.45], "home-7": [0.15, 0.62], "home-8": [0.5, 0.6], "home-9": [0.85, 0.62], "home-10": [0.56, 0.72],
          "away-0": [0.5, 0.95], "away-1": [0.18, 0.76], "away-2": [0.4, 0.755], "away-3": [0.62, 0.755], "away-4": [0.82, 0.76],
          "away-5": [0.18, 0.6], "away-6": [0.4, 0.57], "away-7": [0.6, 0.57], "away-8": [0.8, 0.6], "away-9": [0.42, 0.43], "away-10": [0.58, 0.41],
        },
        ball: "home-5",
      },
      { runs: { "home-8": [0.46, 0.64], "home-10": [0.6, 0.735], "away-6": [0.42, 0.6], "away-9": [0.38, 0.47] }, ball: "home-8" },
      {
        runs: { "home-8": [0.47, 0.68], "home-10": [0.53, 0.86], "home-7": [0.22, 0.78], "home-9": [0.78, 0.8], "away-2": [0.42, 0.82], "away-3": [0.6, 0.83], "away-0": [0.51, 0.955], "away-6": [0.46, 0.65] },
        ball: "home-10",
      },
      { runs: { "home-10": [0.55, 0.88], "home-7": [0.32, 0.88], "away-0": [0.52, 0.965], "away-3": [0.58, 0.875], "away-2": [0.46, 0.86] }, ball: [0.545, 1] },
    ],
  },
  {
    id: "corner",
    name: "Corner to the near post",
    home: "4-3-3",
    away: "4-4-2",
    moves: [
      {
        runs: {
          "home-0": [0.5, 0.2], "home-1": [0.3, 0.55], "home-2": [0.42, 0.86], "home-3": [0.56, 0.85], "home-4": [0.68, 0.56],
          "home-5": [0.36, 0.78], "home-6": [0.52, 0.76], "home-7": [0.985, 0.992], "home-8": [0.38, 0.9], "home-9": [0.5, 0.88], "home-10": [0.62, 0.87],
          "away-0": [0.5, 0.985], "away-1": [0.45, 0.965], "away-2": [0.42, 0.93], "away-3": [0.55, 0.945], "away-4": [0.58, 0.975],
          "away-5": [0.38, 0.87], "away-6": [0.46, 0.9], "away-7": [0.58, 0.9], "away-8": [0.74, 0.93], "away-9": [0.5, 0.6], "away-10": [0.52, 0.8],
        },
        ball: "home-7",
      },
      {
        runs: { "home-10": [0.565, 0.945], "home-9": [0.5, 0.935], "home-3": [0.46, 0.94], "home-2": [0.4, 0.945], "away-7": [0.6, 0.925], "away-3": [0.53, 0.955], "away-0": [0.52, 0.988] },
        ball: "home-10",
      },
      { runs: { "home-9": [0.49, 0.955] }, ball: [0.47, 1] },
    ],
  },
];

const slots = (formation: FormationName, side: "home" | "away") => ({ formation, players: lineup(formation, side).map((s) => s.point) });

/** The board with a sample play on it, showing its first step. */
export function sampleBoard(sample: Sample): Board {
  let board = still(slots(sample.home, "home"), slots(sample.away, "away"), [0.5, 0.5], []);
  sample.moves.forEach(({ runs, ball }, i) => {
    if (i) board = addStep(board);
    for (const [id, point] of Object.entries(runs) as [TokenId, Point][]) board = moveToken(board, id, point);
    // At a player's feet: a metre ahead, on the side of the goal they attack.
    let spot = ball as Point;
    if (typeof ball === "string") {
      const [side, index] = ball.split("-");
      const [x, y] = board[side as "home" | "away"].players[Number(index)];
      spot = [x, Math.min(y + (side === "home" ? 0.008 : -0.008), 0.985)];
    }
    board = moveToken(board, "ball", spot);
  });
  return goToStep(board, 0);
}
