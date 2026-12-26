"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PLAYERS, parseToken } from "@/lib/board/state";
import type { Frame, Point, TokenId } from "@/lib/board/state";
import { PITCH } from "@/lib/play/math";
import { Timeline } from "@/lib/play/timeline";
import type { Moment } from "@/lib/play/timeline";

export interface Playback {
  /** Whether the pitch shows the play instead of the step being edited. */
  open: boolean;
  running: boolean;
  slow: boolean;
  /** The step being played. */
  step: number;
  /** Moves the clock and says what to show. Whoever draws the pitch calls it once a frame. */
  tick: (seconds: number) => Moment | null;
  /** Where the flat board shows a token during the play. */
  point: (id: TokenId) => Point | null;
  start: (steps?: Frame[]) => void;
  pause: () => void;
  stop: () => void;
  /** From 0 to 1. */
  seek: (share: number) => void;
  setSlow: (slow: boolean) => void;
  /** Tells a listener, on every frame, how far the play has got: from 0 to 1. */
  watch: (listener: (share: number) => void) => () => void;
}

/** The clock of a play. The 3D pitch runs it from its own frames; the flat board, from the ones requested here. */
export function usePlayback(steps: Frame[], flat: boolean): Playback {
  const [mode, setMode] = useState<"closed" | "running" | "paused">("closed");
  const [slow, setSlow] = useState(false);
  const [step, setStep] = useState(0);
  const [moment, setMoment] = useState<Moment | null>(null);
  const time = useRef(0);
  const solved = useRef<{ steps: Frame[]; timeline: Timeline } | null>(null);
  const listeners = useRef(new Set<(share: number) => void>());
  const now = useRef({ mode, slow, steps });
  now.current = { mode, slow, steps };

  /** The play is solved once and again only after it changes. */
  const solve = useCallback((frames: Frame[]): Timeline => {
    if (solved.current?.steps !== frames) solved.current = { steps: frames, timeline: new Timeline(frames) };
    return solved.current.timeline;
  }, []);

  const tell = useCallback((timeline: Timeline) => {
    const share = time.current / timeline.duration;
    listeners.current.forEach((listener) => listener(share));
    setStep(timeline.stepAt(time.current));
  }, []);

  const tick = useCallback(
    (seconds: number): Moment | null => {
      const { mode, slow, steps } = now.current;
      if (mode === "closed" || steps.length < 2) return null;
      const timeline = solve(steps);
      if (mode === "running") {
        time.current = Math.min(time.current + seconds * (slow ? 0.4 : 1), timeline.duration);
        if (time.current >= timeline.duration) setMode("paused");
        tell(timeline);
      }
      return timeline.at(time.current);
    },
    [solve, tell],
  );

  // The flat board has no loop of its own.
  useEffect(() => {
    if (!flat || mode === "closed") {
      setMoment(null);
      return;
    }
    let last = 0, frame = 0;
    const draw = (at: number) => {
      setMoment(tick(last ? Math.min((at - last) / 1000, 0.1) : 0));
      last = at;
      if (now.current.mode === "running") frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [flat, mode, tick]);

  const start = useCallback(
    (next?: Frame[]) => {
      const frames = next ?? now.current.steps;
      if (frames.length < 2) return;
      const timeline = solve(frames);
      if (next || now.current.mode === "closed" || time.current >= timeline.duration) time.current = 0;
      setMode("running");
    },
    [solve],
  );
  const pause = useCallback(() => setMode("paused"), []);
  const stop = useCallback(() => setMode("closed"), []);
  const seek = useCallback(
    (share: number) => {
      const { steps } = now.current;
      if (steps.length < 2) return;
      const timeline = solve(steps);
      time.current = share * timeline.duration;
      setMode("paused");
      tell(timeline);
      if (flat) setMoment(timeline.at(time.current));
    },
    [flat, solve, tell],
  );
  const watch = useCallback((listener: (share: number) => void) => {
    listeners.current.add(listener);
    return () => void listeners.current.delete(listener);
  }, []);

  const point = useCallback(
    (id: TokenId): Point | null => {
      if (!moment) return null;
      const player = parseToken(id);
      const [x, z] = player ? moment.players[player.index + (player.side === "home" ? 0 : PLAYERS)].at : [moment.ball[0], moment.ball[2]];
      return [x / PITCH.width + 0.5, z / PITCH.length + 0.5];
    },
    [moment],
  );

  return useMemo(
    () => ({ open: mode !== "closed", running: mode === "running", slow, step, tick, point, start, pause, stop, seek, setSlow, watch }),
    [mode, slow, step, tick, point, start, pause, stop, seek, watch],
  );
}
