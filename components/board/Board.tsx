"use client";

import { useCallback, useEffect, useId, useMemo, useReducer, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { Pitch, Tokens } from "@/components/ui/PitchSVG";
import { INK, look, ringNodes, strokeNodes, tokenAt, tokenKind, tokenNodes } from "@/lib/board/scene";
import type { TokenKind } from "@/lib/board/scene";
import {
  FORMATIONS,
  INKS,
  PLAYERS,
  addStep,
  addStroke,
  clampPoint,
  clearStrokes,
  defaultBoard,
  goToStep,
  makeStroke,
  metres,
  moveToken,
  removeStep,
  sameBoard,
  setFormation,
  tokenName,
  tokenPoint,
  zone,
} from "@/lib/board/state";
import type { Board as BoardState, FormationName, Ink, Point, Side, StrokeKind, TokenId, Tool } from "@/lib/board/state";
import { STORAGE_KEY, parse, serialize } from "@/lib/board/storage";
import { exportName } from "@/lib/board/svg";
import { nudge, toField, viewSize } from "@/lib/board/view";
import type { Orientation } from "@/lib/board/view";
import type { CameraName } from "@/lib/play/camera";
import { SAMPLES, sampleBoard } from "@/lib/play/samples";
import type { Sample } from "@/lib/play/samples";
import { passingDrill, resolveLesson, playNames, exercises } from "@/lib/play/training";
import { RosterEditor, useRoster } from "./Roster";
import { Nodes } from "./Nodes";
import { PlayBar } from "./PlayBar";
import { ViewBar } from "./ViewBar";
import { Pitch3D } from "./Pitch3D";
import type { Pitch3DHandle } from "./Pitch3D";
import { savePng, saveBlob } from "./savePng";
import { usePlayback } from "./usePlayback";
import { AlertIcon, ArrowIcon, CheckIcon, DownloadIcon, DrawIcon, EraseIcon, MoveIcon, ResetIcon, UndoIcon } from "./icons";

// ------------------------------------------------------------------ history

interface Step {
  board: BoardState;
  tag?: string;
  at: number;
}

interface Model {
  board: BoardState;
  past: Step[];
}

type Action =
  | { type: "load"; board: BoardState }
  | { type: "commit"; board: BoardState; tag?: string; at: number }
  | { type: "step"; step: number }
  | { type: "undo" };

const HISTORY = 60;

function reduce(model: Model, action: Action): Model {
  if (action.type === "load") return { board: action.board, past: [] };
  // Looking at another step changes nothing worth undoing.
  if (action.type === "step") return { ...model, board: goToStep(model.board, action.step) };
  const last = model.past[model.past.length - 1];
  if (action.type === "undo") return last ? { board: last.board, past: model.past.slice(0, -1) } : model;
  if (sameBoard(model.board, action.board)) return model;
  // Several presses of an arrow key on the same token are one step back.
  if (action.tag && last?.tag === action.tag && action.at - last.at < 1500) {
    return { board: action.board, past: [...model.past.slice(0, -1), { ...last, at: action.at }] };
  }
  return {
    board: action.board,
    past: [...model.past, { board: model.board, tag: action.tag, at: action.at }].slice(-HISTORY),
  };
}

// ------------------------------------------------------------------ small pieces

const VIEW_KEY = "soccerboard.view.v1";
const PORTRAIT_PHONE = "(max-width: 639px) and (orientation: portrait)";
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const TOKENS: { id: TokenId; kind: TokenKind; label: string; order: number }[] = [
  ...(["home", "away"] as Side[]).flatMap((side) =>
    Array.from({ length: PLAYERS }, (_, i) => ({
      id: `${side}-${i}` as TokenId,
      kind: tokenKind(side, i),
      label: String(i + 1),
      order: i,
    })),
  ),
  { id: "ball", kind: "ball", label: "", order: 0 },
];

function ToolButton({
  label,
  pressed,
  disabled,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className="board-tool"
    >
      {children}
      <span className="board-tool-label" aria-hidden="true">
        {label}
      </span>
    </button>
  );
}

function Lineup({
  es,
  squad,
  side,
  hint,
  current,
  onPick,
}: {
  es: boolean;
  squad?: string;
  side: Side;
  hint: string;
  current: FormationName;
  onPick: (formation: FormationName) => void;
}) {
  const name = side === "home" ? (es ? "Local" : "Home") : es ? "Visitante" : "Away";
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2.5 flex w-full items-center gap-2 text-sm font-semibold text-white">
        <span
          aria-hidden="true"
          className={`h-3 w-3 rounded-full ring-2 ring-white ${side === "home" ? "bg-kit-home" : "bg-kit-away"}`}
        />
        <span className="truncate">{squad || name}</span>
        <span className="font-normal text-white/60">{hint}</span>
      </legend>
      <div className="grid grid-cols-3 gap-1.5">
        {FORMATIONS.map((formation) => (
          <button
            key={formation}
            type="button"
            aria-pressed={formation === current}
            aria-label={`${name}: ${formation}`}
            onClick={() => onPick(formation)}
            className="board-chip"
          >
            {formation}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

// ------------------------------------------------------------------ the board

export default function Board({ es = false }: { es?: boolean }) {
  const roster = useRoster();
  const storageKey = useRef(STORAGE_KEY);
  const [lesson, setLesson] = useState("");
  const [model, dispatch] = useReducer(reduce, undefined, () => ({ board: defaultBoard(), past: [] }));
  const { board } = model;
  const [orientation, setOrientation] = useState<Orientation | null>(null);
  const [scale, setScale] = useState(0.8);
  const [tool, setTool] = useState<Tool>("move");
  const [ink, setInk] = useState<Ink>("chalk");
  const [drag, setDrag] = useState<{ id: TokenId; point: Point } | null>(null);
  const [draft, setDraft] = useState<Point[] | null>(null);
  const [glide, setGlide] = useState(false);
  const [ready, setReady] = useState(false);
  const [storage, setStorage] = useState<"on" | "off">("on");
  const [shot, setShot] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [message, setMessage] = useState("");
  const [solid, setSolid] = useState(false);
  const [solidState, setSolidState] = useState<"loading" | "ready" | "failed">("loading");
  const [camera, setCamera] = useState<CameraName>("broadcast");
  const [night, setNight] = useState(false);
  const playback = usePlayback(board.steps, !solid || solidState === "failed");
  const pitch3d = useRef<Pitch3DHandle | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const pitchRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ pointer: number; id: TokenId; dx: number; dy: number } | null>(null);
  const drawRef = useRef<{ pointer: number; points: Point[] } | null>(null);
  const toolRef = useRef<Tool>(tool);
  const boardRef = useRef(board);
  const saved = useRef("");
  const glideTimer = useRef(0);
  const keysId = useId();
  const lightId = useId().replace(/:/g, "");

  toolRef.current = tool;
  boardRef.current = board;

  const startGlide = useCallback(() => {
    setGlide(true);
    window.clearTimeout(glideTimer.current);
    glideTimer.current = window.setTimeout(() => setGlide(false), 950);
  }, []);

  const commit = useCallback((next: BoardState, tag?: string) => {
    dispatch({ type: "commit", board: next, tag, at: Date.now() });
    // The note about the saved image belongs to the board as it was.
    setShot((state) => (state === "busy" ? state : "idle"));
  }, []);

  // The pitch stands upright on a phone held upright and lies on its side everywhere else.
  useEffect(() => {
    const query = window.matchMedia(PORTRAIT_PHONE);
    const read = () => setOrientation(query.matches ? "portrait" : "landscape");
    read();
    query.addEventListener("change", read);
    return () => query.removeEventListener("change", read);
  }, []);

  // The board of the last visit, if this browser kept one.
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    const handleLessonChange = () => {
      const next = window.location.hash.slice(1);
      if (next !== hash && (resolveLesson(next) || next === "3d" || (!next && hash))) window.location.reload();
    };
    window.addEventListener("hashchange", handleLessonChange);
    const training = resolveLesson(hash);
    // A training link uses its own workspace. It cannot overwrite a coach's original board.
    if (training) {
      storageKey.current = STORAGE_KEY + "." + hash;
      setLesson(hash);
    }
    let kept: BoardState | null = null;
    try {
      kept = parse(window.localStorage.getItem(storageKey.current));
    } catch {
      setStorage("off");
    }
    if (kept && !sameBoard(kept, defaultBoard())) {
      dispatch({ type: "load", board: kept });
      startGlide();
    }
    const invited = hash === "3d" || (training?.steps.length ?? 0) > 1;
    if (training && !kept) dispatch({ type: "load", board: training });
    else if (hash === "3d" && !kept) dispatch({ type: "load", board: sampleBoard(SAMPLES[0]) });
    try {
      setSolid(invited || (!training && window.localStorage.getItem(VIEW_KEY) === "3d"));
    } catch {
      setSolid(invited);
    }
    saved.current = serialize(kept ?? defaultBoard());
    setReady(true);
    return () => {
      window.clearTimeout(glideTimer.current);
      window.removeEventListener("hashchange", handleLessonChange);
    };
  }, [startGlide]);

  // Every change is written a moment later; nothing is written before the stored board has been read.
  useEffect(() => {
    if (!ready || storage === "off") return;
    const text = serialize(board);
    if (text === saved.current) return;
    const write = () => {
      try {
        window.localStorage.setItem(storageKey.current, text);
        saved.current = text;
      } catch {
        setStorage("off");
      }
    };
    const timer = window.setTimeout(write, 200);
    return () => window.clearTimeout(timer);
  }, [board, ready, storage]);

  // Leaving the page inside that moment must not lose the last move.
  useEffect(() => {
    if (!ready || storage === "off") return;
    const flush = () => {
      const text = serialize(boardRef.current);
      if (text === saved.current) return;
      try {
        window.localStorage.setItem(storageKey.current, text);
        saved.current = text;
      } catch {
        // The note about storage is already on screen.
      }
    };
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, [ready, storage]);

  // Line weights and token sizes are chosen in screen pixels, so the drawing needs to know its own size.
  useEffect(() => {
    const pitch = pitchRef.current;
    if (!pitch || !orientation) return;
    const measure = () => {
      const width = pitch.getBoundingClientRect().width;
      if (width > 0) setScale(Math.round((width / viewSize(orientation).width) * 1000) / 1000);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(pitch);
    return () => observer.disconnect();
  }, [orientation]);

  // A finger on a token, or on the pitch while drawing, must not scroll the page.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const hold = (event: TouchEvent) => {
      const onToken = event.target instanceof Element && event.target.closest("[data-token]");
      if (toolRef.current !== "move" || onToken || dragRef.current) event.preventDefault();
    };
    svg.addEventListener("touchstart", hold, { passive: false });
    svg.addEventListener("touchmove", hold, { passive: false });
    return () => {
      svg.removeEventListener("touchstart", hold);
      svg.removeEventListener("touchmove", hold);
    };
  }, [orientation, solid, solidState]);

  const scene = useMemo(() => look(orientation ?? "landscape", scale), [orientation, scale]);
  const art = useMemo(
    () =>
      Object.fromEntries(
        TOKENS.map((t) => [t.id, { nodes: tokenNodes(t.kind, t.label, scene), ring: ringNodes(t.kind, scene) }]),
      ),
    [scene],
  );
  const strokes = useMemo(() => board.strokes.map((stroke) => strokeNodes(stroke, scene)), [board.strokes, scene]);

  const fieldAt = useCallback(
    (clientX: number, clientY: number): Point | null => {
      const matrix = svgRef.current?.getScreenCTM();
      if (!matrix || !orientation) return null;
      const spot = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
      return toField(spot.x, spot.y, orientation);
    },
    [orientation],
  );

  // ---- the play and the 3D pitch

  const showStep = (step: number) => {
    playback.stop();
    if (step === board.step) return;
    dispatch({ type: "step", step });
    startGlide();
    setMessage(es ? `Paso ${step + 1} de ${board.steps.length}` : `Step ${step + 1} of ${board.steps.length}.`);
  };

  /** Any change to the board starts from the step on screen, not from the middle of the play. */
  const halt = () => {
    if (!playback.open) return false;
    const step = playback.step;
    playback.stop();
    dispatch({ type: "step", step });
    startGlide();
    return true;
  };

  const newStep = () => {
    playback.stop();
    commit(addStep(board));
    setTool("move");
    setMessage(
      es
        ? `Paso ${board.step + 2} añadido. Mueve los jugadores y el balón.`
        : `Step ${board.step + 2} added. Move the players and the ball to where they end up.`,
    );
  };

  const dropStep = () => {
    playback.stop();
    commit(removeStep(board));
    startGlide();
    setMessage(es ? "Paso eliminado. Usa Deshacer para recuperarlo." : "Step removed. Undo brings it back.");
  };

  const loadSample = (sample: Sample) => {
    playback.stop();
    const next = sampleBoard(sample);
    commit(next);
    startGlide();
    playback.start(next.steps);
    setMessage(
      es
        ? `${playNames[sample.id] ?? sample.name}. Deshacer recupera tu pizarra.`
        : `${sample.name} loaded. Undo brings your board back.`,
    );
  };

  const show3d = (on: boolean) => {
    setSolid(on);
    if (on) {
      setTool("move");
      setSolidState("loading");
    }
    try {
      window.localStorage.setItem(VIEW_KEY, on ? "3d" : "flat");
    } catch {
      // The choice lasts as long as the page.
    }
  };

  const announce = (id: TokenId, point: Point) =>
    es
      ? `${id === "ball" ? "Balón" : (id.startsWith("home") ? "Local " : "Visitante ") + (Number(id.split("-")[1]) + 1)}, ${Math.round(point[1] * 105)} metros de la portería local, ${Math.round(point[0] * 68)} metros de la banda derecha local.`
      : `${tokenName(board, id)}: ${zone(id, point)}.`;
  const moved = (id: TokenId, to: Point) => {
    const point = clampPoint(to);
    commit(moveToken(board, id, point));
    setMessage(announce(id, point));
  };

  // ---- dragging a token

  const grab = (event: ReactPointerEvent<SVGGElement>, id: TokenId) => {
    if (tool !== "move" || event.button !== 0 || dragRef.current || halt()) return;
    const at = fieldAt(event.clientX, event.clientY);
    if (!at) return;
    const from = tokenPoint(board, id);
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { pointer: event.pointerId, id, dx: from[0] - at[0], dy: from[1] - at[1] };
    setDrag({ id, point: from });
  };

  const carried = (event: ReactPointerEvent<SVGGElement>): Point | null => {
    const held = dragRef.current;
    if (!held || held.pointer !== event.pointerId) return null;
    const at = fieldAt(event.clientX, event.clientY);
    return at ? clampPoint([at[0] + held.dx, at[1] + held.dy]) : null;
  };

  const carry = (event: ReactPointerEvent<SVGGElement>) => {
    const point = carried(event);
    if (point && dragRef.current) setDrag({ id: dragRef.current.id, point });
  };

  const drop = (event: ReactPointerEvent<SVGGElement>) => {
    const held = dragRef.current;
    const point = carried(event);
    if (!held || held.pointer !== event.pointerId) return;
    dragRef.current = null;
    setDrag(null);
    if (!point) return;
    commit(moveToken(board, held.id, point));
    setMessage(announce(held.id, point));
  };

  const letGo = (event: ReactPointerEvent<SVGGElement>) => {
    if (dragRef.current?.pointer !== event.pointerId) return;
    dragRef.current = null;
    setDrag(null);
  };

  const step = (event: ReactKeyboardEvent<SVGGElement>, id: TokenId) => {
    const direction = ARROWS[event.key];
    if (!direction || !orientation || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    if (halt()) return;
    const point = clampPoint(nudge(tokenPoint(board, id), direction[0], direction[1], event.shiftKey ? 5 : 1, orientation));
    commit(moveToken(board, id, point), `key:${id}`);
    setMessage(announce(id, point));
  };

  // ---- drawing

  const startDraw = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (tool === "move" || event.button !== 0 || drawRef.current || halt()) return;
    const at = fieldAt(event.clientX, event.clientY);
    if (!at) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawRef.current = { pointer: event.pointerId, points: [clampPoint(at)] };
    setDraft(drawRef.current.points);
  };

  const draw = (event: ReactPointerEvent<SVGSVGElement>) => {
    const line = drawRef.current;
    if (!line || line.pointer !== event.pointerId) return;
    const native = event.nativeEvent;
    const samples = typeof native.getCoalescedEvents === "function" ? native.getCoalescedEvents() : [];
    let points = line.points;
    for (const sample of samples.length ? samples : [native]) {
      const at = fieldAt(sample.clientX, sample.clientY);
      if (!at) continue;
      const point = clampPoint(at);
      if (tool === "arrow") points = [points[0], point];
      else if (metres(points[points.length - 1], point) > 0.35) points = [...points, point];
    }
    if (points !== line.points) {
      line.points = points;
      setDraft(points);
    }
  };

  const endDraw = (event: ReactPointerEvent<SVGSVGElement>, keep: boolean) => {
    const line = drawRef.current;
    if (!line || line.pointer !== event.pointerId) return;
    drawRef.current = null;
    setDraft(null);
    const stroke = keep && tool !== "move" ? makeStroke(tool as StrokeKind, ink, line.points) : null;
    if (!stroke) return;
    commit(addStroke(board, stroke));
    setMessage(
      es ? (tool === "arrow" ? "Flecha dibujada." : "Línea dibujada.") : tool === "arrow" ? "Arrow drawn." : "Line drawn.",
    );
  };

  // ---- the controls

  const pickTool = (next: Tool) => {
    playback.stop();
    setTool(next);
    // Lines are drawn on the flat board and show on the grass of the 3D one.
    if (next !== "move" && solid) show3d(false);
  };

  const pickFormation = (side: Side, formation: FormationName) => {
    playback.stop();
    commit(setFormation(board, side, formation));
    startGlide();
    setMessage(
      es
        ? `${side === "home" ? "Local" : "Visitante"} en ${formation}`
        : `${side === "home" ? "Home" : "Away"} lined up in a ${formation}.`,
    );
  };

  const undo = () => {
    playback.stop();
    dispatch({ type: "undo" });
    setShot((state) => (state === "busy" ? state : "idle"));
    startGlide();
    setMessage(es ? "Se deshizo el último cambio." : "Last change undone.");
  };

  const clear = () => {
    commit(clearStrokes(board));
    setMessage(es ? "Dibujos borrados. Usa Deshacer para recuperarlos." : "Drawings cleared. Undo brings them back.");
  };

  const reset = () => {
    playback.stop();
    commit(defaultBoard());
    startGlide();
    setMessage(es ? "Pizarra restablecida. Usa Deshacer para recuperarla." : "Board reset. Undo brings it back.");
  };

  const save = async () => {
    if (!orientation || shot === "busy") return;
    setShot("busy");
    try {
      const picture = solid ? await pitch3d.current?.picture() : null;
      if (picture) saveBlob(picture, exportName(board));
      else await savePng(board, orientation, scene.token);
      setShot("done");
      setMessage(es ? `Imagen guardada como ${exportName(board)}` : `Image saved as ${exportName(board)}.`);
    } catch {
      setShot("error");
      setMessage(es ? "No se pudo crear la imagen." : "The image could not be made.");
    }
  };

  const draftStroke =
    draft && draft.length > 1 && tool !== "move" ? strokeNodes({ kind: tool, ink, points: draft }, scene) : null;
  const hit = Math.max(scene.token / 2, 22 / scale);
  const untouched = sameBoard(board, defaultBoard());
  const facing = es
    ? orientation === "portrait"
      ? ["arriba", "abajo"]
      : ["izquierda", "derecha"]
    : orientation === "portrait"
      ? ["top", "bottom"]
      : ["left", "right"];
  const view = viewSize(orientation ?? "landscape");

  return (
    <div className="board-shell">
      <div className="board-toolbar" role="group" aria-label={es ? "Herramientas" : "Board tools"}>
        <div className="board-tools">
          <ToolButton label={es ? "Mover" : "Move"} pressed={tool === "move"} onClick={() => pickTool("move")}>
            <MoveIcon />
          </ToolButton>
          <ToolButton label={es ? "Dibujar" : "Draw"} pressed={tool === "free"} onClick={() => pickTool("free")}>
            <DrawIcon />
          </ToolButton>
          <ToolButton label={es ? "Flecha" : "Arrow"} pressed={tool === "arrow"} onClick={() => pickTool("arrow")}>
            <ArrowIcon />
          </ToolButton>
        </div>
        <span className="board-rule" aria-hidden="true" />
        <div className="board-tools" role="group" aria-label={es ? "Color del trazo" : "Line colour"}>
          {INKS.map((id) => (
            <button
              key={id}
              type="button"
              title={INK[id].name}
              aria-label={es ? { chalk: "Blanco", sun: "Amarillo", sky: "Azul" }[id] : `${INK[id].name} line`}
              aria-pressed={ink === id}
              onClick={() => {
                setInk(id);
                if (tool === "move") pickTool("free");
              }}
              className="board-ink"
            >
              <span style={{ background: INK[id].color }}>{ink === id ? <CheckIcon className="h-3.5 w-3.5" /> : null}</span>
            </button>
          ))}
        </div>
        <span className="board-rule" aria-hidden="true" />
        <div className="board-tools">
          <ToolButton label={es ? "Deshacer" : "Undo"} disabled={model.past.length === 0} onClick={undo}>
            <UndoIcon />
          </ToolButton>
          <ToolButton label={es ? "Borrar" : "Clear"} disabled={board.strokes.length === 0} onClick={clear}>
            <EraseIcon />
          </ToolButton>
        </div>
      </div>

      <div className="board-stage">
        <a href="#board-lineups" className="board-skip">
          {es ? "Ir a las alineaciones" : "Skip the pitch"}
        </a>
        <ViewBar
          es={es}
          solid={solid}
          onView={show3d}
          camera={camera}
          onCamera={setCamera}
          night={night}
          onNight={setNight}
          ready={solidState === "ready"}
        />
        <div ref={pitchRef} className="board-pitch" aria-busy={!orientation || (solid && solidState === "loading")}>
          {solid ? (
            <Pitch3D
              es={es}
              ref={pitch3d}
              board={board}
              camera={camera}
              night={night}
              tick={playback.tick}
              onMove={moved}
              onState={setSolidState}
              onFlat={() => show3d(false)}
            />
          ) : null}
          {solid && solidState === "ready" ? null : orientation ? (
            <svg
              ref={svgRef}
              viewBox={`0 0 ${view.width} ${view.height}`}
              className="board-svg"
              data-tool={tool}
              role="group"
              aria-label={
                es
                  ? `Pizarra. Local azul, ${facing[0]}. Visitante rojo, ${facing[1]}.`
                  : `Tactical board. Home, in blue, defends the ${facing[0]} goal. Away, in red, defends the ${facing[1]} goal.`
              }
              onPointerDown={startDraw}
              onPointerMove={draw}
              onPointerUp={(event) => endDraw(event, true)}
              onPointerCancel={(event) => endDraw(event, false)}
            >
              <Pitch scene={scene} lightId={lightId} />
              <g aria-hidden="true">
                {strokes.map((nodes, i) => (
                  <Nodes key={i} list={nodes} />
                ))}
                {draftStroke ? <Nodes list={draftStroke} /> : null}
              </g>
              {TOKENS.map(({ id, order }) => {
                const held = drag !== null && drag.id === id;
                const point = drag !== null && drag.id === id ? drag.point : (playback.point(id) ?? tokenPoint(board, id));
                const [x, y] = tokenAt(point, orientation);
                return (
                  <g
                    key={id}
                    data-token={id}
                    className="board-token"
                    data-glide={glide && !held ? "" : undefined}
                    data-held={held ? "" : undefined}
                    data-live={playback.open ? "" : undefined}
                    style={{ transform: `translate(${x}px, ${y}px)`, "--i": order } as CSSProperties}
                    tabIndex={0}
                    role="button"
                    aria-roledescription="movable token"
                    aria-label={
                      es
                        ? id === "ball"
                          ? "Balón"
                          : `${id.startsWith("home") ? "Local" : "Visitante"} ${order + 1} ${roster.names[id] ?? ""}`
                        : `${tokenName(board, id)}. ${zone(id, point)}.`
                    }
                    aria-describedby={keysId}
                    onPointerDown={(event) => grab(event, id)}
                    onPointerMove={carry}
                    onPointerUp={drop}
                    onPointerCancel={letGo}
                    onLostPointerCapture={letGo}
                    onKeyDown={(event) => step(event, id)}
                  >
                    <circle r={hit} fill="transparent" />
                    <g className="board-token-art">
                      <Nodes list={art[id].nodes} />
                    </g>
                    {roster.names[id] && (
                      <text
                        y={scene.token * 0.88}
                        fontSize={scene.token * 0.34}
                        fontWeight="700"
                        textAnchor="middle"
                        fill="white"
                        stroke="#0a2630"
                        strokeWidth={scene.token * 0.11}
                        paintOrder="stroke"
                        pointerEvents="none"
                      >
                        {roster.names[id]}
                      </text>
                    )}
                    <g className="board-ring">
                      <Nodes list={art[id].ring} />
                    </g>
                  </g>
                );
              })}
              {drag ? (
                // The token in hand is drawn again on top of every other one.
                <g
                  className="board-lift"
                  style={{ transform: `translate(${tokenAt(drag.point, orientation).join("px, ")}px)` }}
                  aria-hidden="true"
                >
                  <g transform="scale(1.14)">
                    <Nodes list={art[drag.id].nodes} />
                    <Nodes list={art[drag.id].ring} />
                  </g>
                </g>
              ) : null}
            </svg>
          ) : (
            // Before the page knows how the screen is held, both pitches are there and CSS shows one.
            (["landscape", "portrait"] as Orientation[]).map((way) => {
              const size = viewSize(way);
              const still = look(way, way === "portrait" ? 0.48 : 0.8);
              return (
                <svg
                  key={way}
                  viewBox={`0 0 ${size.width} ${size.height}`}
                  className={`board-svg board-${way}-only`}
                  aria-hidden="true"
                >
                  <Pitch scene={still} lightId={`${lightId}-${way}`} />
                  <Tokens board={board} scene={still} />
                </svg>
              );
            })
          )}
        </div>
        {lesson && es && (
          <div className="study-name">
            {exercises.find((e) => e.id === lesson)?.name ?? playNames[lesson] ?? "Formación " + lesson}
          </div>
        )}
        <PlayBar
          es={es}
          steps={board.steps.length}
          step={board.step}
          playback={playback}
          onStep={showStep}
          onAdd={newStep}
          onRemove={dropStep}
          onSample={loadSample}
        />
        <p id={keysId} className="sr-only">
          {es
            ? "Usa las flechas para mover un metro o Mayús y las flechas para mover cinco."
            : "Arrow keys move this token one metre. Hold Shift to move it five metres."}
        </p>
        <p className="sr-only" role="status" aria-live="polite">
          {message}
        </p>
      </div>

      <div id="board-lineups" className="board-panel" tabIndex={-1}>
        <h2 className="sr-only">{es ? "Alineaciones e imagen" : "Lineups and image"}</h2>
        <Lineup
          es={es}
          squad={roster.names.home}
          side="home"
          hint={es ? facing[0] : `defends the ${facing[0]} goal`}
          current={board.home.formation}
          onPick={(f) => pickFormation("home", f)}
        />
        <Lineup
          es={es}
          squad={roster.names.away}
          side="away"
          hint={es ? facing[1] : `defends the ${facing[1]} goal`}
          current={board.away.formation}
          onPick={(f) => pickFormation("away", f)}
        />
        <div className="board-actions">
          <RosterEditor es={es} {...roster} />
          {board.steps.length === 1 && (
            <button
              type="button"
              className="board-primary"
              onClick={() => {
                const next = passingDrill(board);
                commit(next);
                playback.start(next.steps);
              }}
            >
              {es ? "Simular pases con mi once" : "Simulate a passing drill"}
            </button>
          )}
          {lesson && (
            <>
              <button
                type="button"
                className="board-quiet"
                onClick={() => {
                  const original = resolveLesson(lesson);
                  if (original) {
                    playback.stop();
                    commit(original);
                  }
                }}
              >
                {es ? "Reiniciar ejercicio" : "Restart exercise"}
              </button>
              <a
                className="board-quiet"
                href={es ? "/pizarra" : "/board"}
                onClick={(e) => {
                  e.preventDefault();
                  window.history.replaceState(null, "", window.location.pathname);
                  window.location.reload();
                }}
              >
                {es ? "Volver a mi pizarra" : "Back to my board"}
              </a>
            </>
          )}
          <button
            type="button"
            onClick={save}
            disabled={!orientation || shot === "busy"}
            aria-busy={shot === "busy"}
            className="board-primary"
          >
            <DownloadIcon />
            {shot === "busy" ? (es ? "Preparando…" : "Making the image…") : es ? "Guardar PNG" : "Save as PNG"}
          </button>
          <button type="button" onClick={reset} disabled={untouched} className="board-quiet">
            <ResetIcon className="h-4 w-4" />
            {es ? "Restablecer pizarra" : "Reset board"}
          </button>
          {shot === "done" ? (
            <p className="board-note">
              <CheckIcon className="h-4 w-4 shrink-0 text-pitch-bright" />
              <span>
                {es ? "Se guardó como " : "Saved to your downloads as "}
                {exportName(board)}
              </span>
            </p>
          ) : null}
          {shot === "error" ? (
            <p className="board-note" role="alert">
              <AlertIcon className="h-4 w-4 shrink-0 text-sun" />
              <span>
                {es
                  ? "No se pudo crear la imagen. Vuelve a pulsar Guardar PNG."
                  : "The image could not be made. Press Save as PNG again."}
              </span>
            </p>
          ) : null}
          {storage === "on" ? (
            <p className="board-note">
              <CheckIcon className="h-4 w-4 shrink-0 text-pitch-bright" />
              <span>{es ? "Se guarda en este navegador, sin cuenta." : "Kept in this browser. No account needed."}</span>
            </p>
          ) : (
            <p className="board-note">
              <AlertIcon className="h-4 w-4 shrink-0 text-sun" />
              <span>
                {es
                  ? "El navegador no guarda la pizarra. Descarga la imagen antes de salir."
                  : "This browser is not keeping the board: storage is off or the window is private. Save it as an image before you leave."}
              </span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
