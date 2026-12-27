import { addStep, defaultBoard, goToStep, moveToken, setFormation } from "../board/state.ts";
import type { Board, TokenId, Point } from "../board/state.ts";
import { isFormation } from "../board/formations.ts";
import { sampleBoard, SAMPLES } from "./samples.ts";
import type { Sample } from "./samples.ts";

export const playNames: Record<string, string> = {
  "wing-cross": "Centro desde la banda",
  "through-ball": "Pase filtrado",
  corner: "Córner al primer palo",
};

// These are small training exercises inspired by each reading, not play-by-play match data.
export const exercises: Sample[] = [
  {
    id: "real-madrid",
    name: "Cubrir la pérdida",
    home: "4-3-3",
    away: "4-2-3-1",
    moves: [
      {
        runs: {
          "home-5": [0.16, 0.47],
          "home-6": [0.5, 0.35],
          "home-7": [0.71, 0.41],
          "home-8": [0.32, 0.61],
          "home-9": [0.5, 0.65],
          "home-10": [0.9, 0.57],
        },
        ball: "home-7",
      },
      { runs: { "home-5": [0.31, 0.38], "home-8": [0.1, 0.59], "away-6": [0.73, 0.53] }, ball: "home-10" },
      {
        runs: { "home-5": [0.37, 0.35], "home-6": [0.55, 0.34], "home-7": [0.73, 0.46], "away-8": [0.51, 0.44] },
        ball: "away-6",
      },
      { runs: { "home-5": [0.4, 0.32], "home-6": [0.51, 0.38], "home-7": [0.63, 0.41], "away-8": [0.49, 0.43] }, ball: "away-8" },
    ],
  },
  {
    id: "barcelona",
    name: "Cruce y ruptura",
    home: "4-2-3-1",
    away: "4-4-2",
    moves: [
      {
        runs: {
          "home-5": [0.35, 0.42],
          "home-6": [0.6, 0.39],
          "home-8": [0.5, 0.56],
          "home-9": [0.87, 0.57],
          "home-10": [0.52, 0.7],
          "away-3": [0.61, 0.75],
          "away-4": [0.82, 0.77],
        },
        ball: "home-5",
      },
      {
        runs: { "home-10": [0.43, 0.53], "home-8": [0.68, 0.55], "home-9": [0.71, 0.63], "away-3": [0.55, 0.64] },
        ball: "home-10",
      },
      { runs: { "home-8": [0.75, 0.61], "home-9": [0.62, 0.72], "away-4": [0.79, 0.68] }, ball: "home-8" },
      { runs: { "home-9": [0.51, 0.89], "away-3": [0.58, 0.8] }, ball: "home-9" },
      { runs: {}, ball: [0.475, 1] },
    ],
  },
  {
    id: "manchester-city",
    name: "Superioridad por dentro",
    home: "4-3-3",
    away: "3-5-2",
    moves: [
      { runs: { "home-6": [0.44, 0.28], "home-5": [0.37, 0.46], "home-7": [0.67, 0.47] }, ball: "home-0" },
      {
        runs: {
          "home-1": [0.2, 0.15],
          "home-2": [0.5, 0.14],
          "home-3": [0.6, 0.29],
          "home-4": [0.8, 0.15],
          "home-8": [0.07, 0.46],
          "home-9": [0.49, 0.61],
          "home-10": [0.93, 0.46],
          "away-10": [0.64, 0.41],
        },
        ball: "home-2",
      },
      { runs: { "home-3": [0.63, 0.34], "away-9": [0.45, 0.38] }, ball: "home-3" },
      { runs: { "home-7": [0.69, 0.56], "home-10": [0.91, 0.59] }, ball: "home-7" },
    ],
  },
  {
    id: "inter",
    name: "Salir a la marca",
    home: "3-5-2",
    away: "4-2-3-1",
    moves: [
      {
        runs: {
          "away-5": [0.38, 0.62],
          "away-8": [0.28, 0.35],
          "away-10": [0.54, 0.26],
          "home-4": [0.1, 0.31],
          "home-6": [0.49, 0.39],
        },
        ball: "away-5",
      },
      {
        runs: {
          "away-8": [0.31, 0.37],
          "home-1": [0.29, 0.31],
          "home-2": [0.4, 0.17],
          "home-3": [0.62, 0.16],
          "home-4": [0.14, 0.2],
          "home-8": [0.84, 0.2],
        },
        ball: "away-8",
      },
      { runs: { "home-1": [0.3, 0.28], "away-5": [0.4, 0.5] }, ball: "away-5" },
    ],
  },
  {
    id: "paris",
    name: "Llegada del lateral",
    home: "4-3-3",
    away: "3-5-2",
    moves: [
      {
        runs: {
          "home-1": [0.08, 0.5],
          "home-8": [0.19, 0.68],
          "home-9": [0.48, 0.72],
          "home-10": [0.89, 0.65],
          "home-7": [0.68, 0.53],
          "away-1": [0.29, 0.8],
          "away-2": [0.5, 0.83],
          "away-3": [0.72, 0.8],
        },
        ball: "home-7",
      },
      { runs: { "home-1": [0.17, 0.61], "home-9": [0.49, 0.57], "away-2": [0.5, 0.7] }, ball: "home-9" },
      {
        runs: { "home-1": [0.32, 0.75], "home-10": [0.81, 0.83], "home-8": [0.14, 0.81], "away-1": [0.22, 0.83] },
        ball: "home-10",
      },
      { runs: { "home-1": [0.48, 0.91], "away-2": [0.56, 0.88] }, ball: "home-1" },
      { runs: {}, ball: [0.51, 1] },
    ],
  },
  {
    id: "fluminense",
    name: "Atraer para cambiar",
    home: "4-4-2",
    away: "4-3-3",
    moves: [
      { runs: { "home-1": [0.09, 0.3], "home-5": [0.14, 0.43], "home-6": [0.38, 0.23], "home-8": [0.94, 0.45] }, ball: "home-2" },
      { runs: { "home-6": [0.25, 0.24], "home-9": [0.29, 0.42], "away-8": [0.23, 0.44] }, ball: "home-1" },
      { runs: { "home-5": [0.1, 0.4], "away-5": [0.14, 0.5], "away-6": [0.38, 0.54] }, ball: "home-5" },
      { runs: { "home-6": [0.3, 0.3], "home-8": [0.92, 0.61], "away-7": [0.55, 0.61] }, ball: "home-6" },
      { runs: { "home-8": [0.89, 0.7], "away-4": [0.78, 0.79] }, ball: "home-8" },
    ],
  },
];

export function resolveLesson(hash: string): Board | undefined {
  const sample = [...SAMPLES, ...exercises].find((s) => s.id === hash);
  if (sample) return sampleBoard(sample);
  if (isFormation(hash)) return setFormation(defaultBoard(), "home", hash);
}

// Rehearse a short passing pattern without replacing the visitor's formation.
export function passingDrill(board: Board): Board {
  let result = board;
  const first = board.step;
  if (board.steps.length !== 1) return board;
  for (const i of [2, 6, 8, 9]) {
    if (i !== 2) {
      result = addStep(result);
      const [a, b] = result.home.players[i];
      result = moveToken(result, ("home-" + i) as TokenId, [a, Math.min(0.95, b + 0.08)]);
    }
    const [x, y] = result.home.players[i];
    const target: Point = [x, Math.min(0.99, y + 0.009)];
    result = moveToken(result, "ball", target);
  }
  return goToStep(result, first);
}
