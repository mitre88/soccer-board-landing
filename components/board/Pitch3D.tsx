"use client";

import { useEffect, useImperativeHandle, useRef, useState } from "react";
import type { Ref } from "react";
import type { Board, Point, TokenId } from "@/lib/board/state";
import type { CameraName } from "@/lib/play/camera";
import type { Moment } from "@/lib/play/timeline";
import type { Stadium } from "@/lib/stadium/stadium";
import { AlertIcon, MinusIcon, PlusIcon } from "./icons";

export interface Pitch3DHandle {
  picture: () => Promise<Blob>;
}

/** The board on the 3D pitch. three.js and the models arrive only when somebody opens it. */
export function Pitch3D({
  es,
  ref,
  board,
  camera,
  night,
  tick,
  onMove,
  onState,
  onFlat,
}: {
  es: boolean;
  ref: Ref<Pitch3DHandle>;
  board: Board;
  camera: CameraName;
  night: boolean;
  tick: (seconds: number) => Moment | null;
  onMove: (id: TokenId, to: Point) => void;
  onState: (state: "loading" | "ready" | "failed") => void;
  onFlat: () => void;
}) {
  const host = useRef<HTMLDivElement | null>(null);
  const [stadium, setStadium] = useState<Stadium | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // The pitch outlives many renders: it always asks the last one.
  const latest = useRef({ tick, onMove, onState });
  latest.current = { tick, onMove, onState };

  useEffect(() => {
    let gone = false;
    let made: Stadium | null = null;
    const fail = () => {
      if (gone) return;
      setFailed(true);
      latest.current.onState("failed");
    };
    setFailed(false);
    latest.current.onState("loading");
    import("@/lib/stadium/stadium")
      .then(({ Stadium }) => {
        if (gone || !host.current) return null;
        return Stadium.open(host.current, {
          labels: true,
          interactive: true,
          still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          tick: (seconds) => latest.current.tick(seconds),
          onMove: (id, to) => latest.current.onMove(id, to),
          onLost: () => {
            made?.close();
            setStadium(null);
            fail();
          },
        });
      })
      .then((opened) => {
        if (!opened) return;
        if (gone) return opened.close();
        made = opened;
        setStadium(opened);
        latest.current.onState("ready");
      })
      .catch(fail);
    return () => {
      gone = true;
      made?.close();
      setStadium(null);
    };
  }, [attempt]);

  useEffect(() => stadium?.setBoard(board), [stadium, board]);
  useEffect(() => stadium?.setCamera(camera), [stadium, camera]);
  useEffect(() => stadium?.setNight(night), [stadium, night]);

  useEffect(() => {
    if (!stadium || !host.current) return;
    const observer = new IntersectionObserver(([entry]) => stadium.wake(entry.isIntersecting));
    observer.observe(host.current);
    return () => observer.disconnect();
  }, [stadium]);

  useImperativeHandle(
    ref,
    () => ({
      picture: () => (stadium ? stadium.picture() : Promise.reject(new Error("the pitch is not ready"))),
    }),
    [stadium],
  );

  return (
    <>
      <div
        ref={host}
        className="board-solid"
        data-ready={stadium ? "" : undefined}
        role="img"
        aria-label={
          es
            ? "Pizarra en 3D. Usa la vista 2D para mover con el teclado."
            : "The board on a 3D pitch. Use the flat view to move the players with the keyboard."
        }
      />
      {stadium ? (
        <div className="board-zoom" role="group" aria-label="Zoom">
          <button type="button" aria-label={es ? "Acercar" : "Closer"} onClick={() => stadium.zoomBy(1.35)}>
            <PlusIcon className="h-4 w-4" />
          </button>
          <button type="button" aria-label={es ? "Alejar" : "Further"} onClick={() => stadium.zoomBy(1 / 1.35)}>
            <MinusIcon className="h-4 w-4" />
          </button>
        </div>
      ) : failed ? (
        <div className="board-veil" role="alert">
          <AlertIcon className="h-5 w-5 text-sun" />
          <p>{es ? "El campo 3D no se pudo iniciar en este dispositivo." : "The 3D pitch could not start on this device."}</p>
          <div>
            <button type="button" className="board-quiet" onClick={() => setAttempt(attempt + 1)}>
              {es ? "Reintentar" : "Try again"}
            </button>
            <button type="button" className="board-quiet" onClick={onFlat}>
              {es ? "Volver a 2D" : "Use the flat board"}
            </button>
          </div>
        </div>
      ) : (
        <p className="board-loading" role="status">
          {es ? "Abriendo el campo 3D…" : "Opening the 3D pitch…"}
        </p>
      )}
    </>
  );
}
