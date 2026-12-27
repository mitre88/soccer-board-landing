import type { Board } from "@/lib/board/state";
import { boardSvg, exportName, exportSize } from "@/lib/board/svg";
import type { Orientation } from "@/lib/board/view";

/** Draws the board on a canvas and hands the PNG to the browser as a download. */
export async function savePng(board: Board, orientation: Orientation, token: number): Promise<void> {
  const { width, height } = exportSize(orientation);
  const image = new Image();
  image.decoding = "async";
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("the board could not be drawn"));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(boardSvg(board, orientation, token))}`;
  });
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no canvas");
  context.drawImage(image, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("no image");
  saveBlob(blob, exportName(board));
}

export function saveBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
