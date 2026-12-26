import { Nodes } from "@/components/board/Nodes";
import { pitchNodes, tokenAt, tokenKind, tokenNodes } from "@/lib/board/scene";
import type { Look } from "@/lib/board/scene";
import type { Board, Side } from "@/lib/board/state";
import { lightGradient } from "@/lib/board/svg";

/** The pitch and its markings, with nothing on it. */
export function Pitch({ scene, lightId }: { scene: Look; lightId: string }) {
  return (
    <>
      <defs dangerouslySetInnerHTML={{ __html: lightGradient(lightId) }} />
      <Nodes list={pitchNodes(scene, lightId)} />
    </>
  );
}

/** Both teams and the ball where a board has them, without any interaction. */
export function Tokens({ board, scene }: { board: Board; scene: Look }) {
  const sides: Side[] = ["home", "away"];
  const [bx, by] = tokenAt(board.ball, scene.orientation);
  return (
    <>
      {sides.map((side) =>
        board[side].players.map((point, i) => {
          const [x, y] = tokenAt(point, scene.orientation);
          return (
            <g key={`${side}-${i}`} transform={`translate(${x} ${y})`}>
              <Nodes list={tokenNodes(tokenKind(side, i), String(i + 1), scene)} />
            </g>
          );
        }),
      )}
      <g transform={`translate(${bx} ${by})`}>
        <Nodes list={tokenNodes("ball", "", scene)} />
      </g>
    </>
  );
}
