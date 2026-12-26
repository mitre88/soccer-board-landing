// The board as one self-contained SVG document: the PNG export draws this text on a canvas.
// Every colour and size is an attribute, because an SVG used as an image sees no stylesheet.

import { PLAYERS } from "./formations.ts";
import type { Side } from "./formations.ts";
import { COLORS, FONT, look, pitchNodes, strokeNodes, tokenAt, tokenKind, tokenNodes } from "./scene.ts";
import type { Node } from "./scene.ts";
import type { Board } from "./state.ts";
import { APRON, UNIT, viewSize } from "./view.ts";
import type { Orientation } from "./view.ts";

const ATTRIBUTE: Record<string, string> = {
  strokeWidth: "stroke-width",
  strokeOpacity: "stroke-opacity",
  strokeLinecap: "stroke-linecap",
  strokeLinejoin: "stroke-linejoin",
  fillOpacity: "fill-opacity",
  textAnchor: "text-anchor",
  fontFamily: "font-family",
  fontSize: "font-size",
  fontWeight: "font-weight",
};

const escape = (text: string | number): string =>
  String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function nodeToSvg({ tag, attrs, text }: Node): string {
  const written = Object.entries(attrs)
    .map(([name, value]) => ` ${ATTRIBUTE[name] ?? name}="${escape(value)}"`)
    .join("");
  return text === undefined ? `<${tag}${written}/>` : `<${tag}${written}>${escape(text)}</${tag}>`;
}

/** The light over the pitch: a touch brighter in the middle, darker towards the corners. */
export function lightGradient(id: string): string {
  return (
    `<radialGradient id="${id}" cx="50%" cy="50%" r="72%">` +
    `<stop offset="0" stop-color="#FFFFFF" stop-opacity="0.08"/>` +
    `<stop offset="0.5" stop-color="#FFFFFF" stop-opacity="0"/>` +
    // Same place, other colour: a blend from clear white to black would pass through grey and lighten the grass.
    `<stop offset="0.5" stop-color="#000000" stop-opacity="0"/>` +
    `<stop offset="1" stop-color="#000000" stop-opacity="0.3"/>` +
    `</radialGradient>`
  );
}

export const EXPORT_LONG_SIDE = 1600;

export function exportSize(orientation: Orientation): { width: number; height: number } {
  const view = viewSize(orientation);
  const scale = EXPORT_LONG_SIDE / Math.max(view.width, view.height);
  return { width: Math.round(view.width * scale), height: Math.round(view.height * scale) };
}

export function exportName(board: Board): string {
  return `soccerboard-${board.home.formation}-vs-${board.away.formation}.png`;
}

/**
 * The whole board as SVG text. `token` is the token diameter in drawing units: the page passes the one
 * it is showing, so the image matches what is on screen.
 */
export function boardSvg(board: Board, orientation: Orientation, token?: number): string {
  const view = viewSize(orientation);
  const size = exportSize(orientation);
  // Without a size from the page, tokens take the same share of the pitch as on a phone.
  const scene = look(orientation, size.width / view.width, token ?? 0.085 * Math.min(view.width, view.height));
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="0 0 ${view.width} ${view.height}">`,
    `<defs>${lightGradient("light")}</defs>`,
    ...pitchNodes(scene, "light").map(nodeToSvg),
    ...board.strokes.flatMap((stroke) => strokeNodes(stroke, scene)).map(nodeToSvg),
  ];
  for (const side of ["home", "away"] as Side[]) {
    for (let i = 0; i < PLAYERS; i++) {
      const [x, y] = tokenAt(board[side].players[i], orientation);
      parts.push(`<g transform="translate(${x} ${y})">${tokenNodes(tokenKind(side, i), String(i + 1), scene).map(nodeToSvg).join("")}</g>`);
    }
  }
  const [bx, by] = tokenAt(board.ball, orientation);
  parts.push(`<g transform="translate(${bx} ${by})">${tokenNodes("ball", "", scene).map(nodeToSvg).join("")}</g>`);
  // The name of the app, small, on the grass outside the lines.
  const mark = APRON * UNIT;
  parts.push(
    nodeToSvg({
      tag: "text",
      attrs: { x: view.width - mark, y: view.height - mark * 0.3, textAnchor: "end", fontFamily: FONT, fontSize: mark * 0.56, fontWeight: 700, fill: COLORS.line, fillOpacity: 0.62 },
      text: "SoccerBoard Tactics AI",
    }),
    `</svg>`,
  );
  return parts.join("");
}
