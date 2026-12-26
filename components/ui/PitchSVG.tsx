import { Nodes } from "@/components/board/Nodes";
import { look, pitchNodes, strokeNodes, tokenAt, tokenKind, tokenNodes } from "@/lib/board/scene";
import type { Look } from "@/lib/board/scene";
import { addStroke, defaultBoard, makeStroke } from "@/lib/board/state";
import type { Board, Side } from "@/lib/board/state";
import { lightGradient } from "@/lib/board/svg";
import { viewSize } from "@/lib/board/view";

/** The pitch and its markings, with nothing on it. `lineClassName` lets the home page draw the lines in. */
export function Pitch({ scene, lightId, lineClassName }: { scene: Look; lightId: string; lineClassName?: string }) {
  return (
    <>
      <defs dangerouslySetInnerHTML={{ __html: lightGradient(lightId) }} />
      <Nodes list={pitchNodes(scene, lightId)} className={lineClassName} pathLength={lineClassName ? 1000 : undefined} />
    </>
  );
}

/** Both teams and the ball where a board has them, without any interaction. */
export function Tokens({ board, scene, className }: { board: Board; scene: Look; className?: string }) {
  const sides: Side[] = ["home", "away"];
  const [bx, by] = tokenAt(board.ball, scene.orientation);
  return (
    <>
      {sides.map((side) =>
        board[side].players.map((point, i) => {
          const [x, y] = tokenAt(point, scene.orientation);
          return (
            <g key={`${side}-${i}`} transform={`translate(${x} ${y})`}>
              <g className={className} style={className ? { animationDelay: `${0.9 + i * 0.09}s` } : undefined}>
                <Nodes list={tokenNodes(tokenKind(side, i), String(i + 1), scene)} />
              </g>
            </g>
          );
        }),
      )}
      <g transform={`translate(${bx} ${by})`}>
        <g className={className} style={className ? { animationDelay: "1.9s" } : undefined}>
          <Nodes list={tokenNodes("ball", "", scene)} />
        </g>
      </g>
    </>
  );
}

// The board of a first visit, with two runs drawn on it: what the free board looks like in use.
const preview = [
  makeStroke("arrow", "sun", [[0.18, 0.38], [0.3, 0.58]]),
  makeStroke("arrow", "chalk", [[0.5, 0.38], [0.66, 0.52]]),
  makeStroke("free", "sky", [[0.82, 0.38], [0.87, 0.43], [0.9, 0.5], [0.87, 0.57], [0.8, 0.6], [0.72, 0.58]]),
].reduce<Board>((board, stroke) => (stroke ? addStroke(board, stroke) : board), defaultBoard());

/** The pitch of the home page: the same drawing as the free board, with its lines and players coming in. */
export default function PitchSVG() {
  const { width, height } = viewSize("landscape");
  const scene = look("landscape", 0.5);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      xmlns="http://www.w3.org/2000/svg"
      className="block h-full w-full"
      role="img"
      aria-label="A tactical board with two teams, the ball and three runs drawn on the pitch"
    >
      <Pitch scene={scene} lightId="hero-pitch-light" lineClassName="pitch-line" />
      <g className="hero-runs">
        {preview.strokes.map((stroke, i) => (
          <Nodes key={i} list={strokeNodes(stroke, scene)} />
        ))}
      </g>
      <Tokens board={preview} scene={scene} className="hero-token" />
    </svg>
  );
}
