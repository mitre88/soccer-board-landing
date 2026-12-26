"use client";

import { useEffect, useRef } from "react";
import { MAX_STEPS } from "@/lib/board/state";
import { SAMPLES } from "@/lib/play/samples";
import type { Sample } from "@/lib/play/samples";
import { MinusIcon, PauseIcon, PlayIcon, PlusIcon } from "./icons";
import type { Playback } from "./usePlayback";

/** Under the pitch: the steps of the play, the clock, and three plays to start from. */
export function PlayBar({
  steps,
  step,
  playback,
  onStep,
  onAdd,
  onRemove,
  onSample,
}: {
  steps: number;
  step: number;
  playback: Playback;
  onStep: (step: number) => void;
  onAdd: () => void;
  onRemove: () => void;
  onSample: (sample: Sample) => void;
}) {
  const bar = useRef<HTMLInputElement | null>(null);
  const { open, running, slow, watch } = playback;
  const playable = steps > 1;
  const current = open ? playback.step : step;

  // The bar follows the clock without drawing the whole board again.
  useEffect(
    () =>
      watch((share) => {
        if (bar.current) bar.current.value = String(share);
      }),
    [watch],
  );
  useEffect(() => {
    if (!open && bar.current) bar.current.value = "0";
  }, [open]);

  return (
    <div className="board-play" role="group" aria-label="Play">
      <div className="board-steps">
        <span className="board-steps-name" id="board-steps-name">
          Steps
        </span>
        <ol aria-labelledby="board-steps-name">
          {Array.from({ length: steps }, (_, i) => (
            <li key={i}>
              <button type="button" aria-label={`Step ${i + 1}`} aria-current={i === current ? "step" : undefined} onClick={() => onStep(i)} className="board-step">
                {i + 1}
              </button>
            </li>
          ))}
        </ol>
        <button type="button" className="board-step board-step-add" onClick={onAdd} disabled={steps >= MAX_STEPS} title="Add a step after this one">
          <PlusIcon className="h-4 w-4" />
          <span>Add step</span>
        </button>
        {playable ? (
          <button type="button" className="board-step" onClick={onRemove} aria-label={`Remove step ${step + 1}`} title="Remove this step">
            <MinusIcon className="h-4 w-4" />
          </button>
        ) : null}
        <label className="board-samples">
          <span className="sr-only">Load a sample play</span>
          <select
            value=""
            onChange={(event) => {
              const sample = SAMPLES.find((s) => s.id === event.target.value);
              if (sample) onSample(sample);
            }}
          >
            <option value="" disabled>
              Sample plays
            </option>
            {SAMPLES.map((sample) => (
              <option key={sample.id} value={sample.id}>
                {sample.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {playable ? (
        <div className="board-clock">
          <button type="button" className="board-go" onClick={() => (running ? playback.pause() : playback.start())}>
            {running ? <PauseIcon /> : <PlayIcon />}
            {running ? "Pause" : "Play"}
          </button>
          <input
            ref={bar}
            type="range"
            min="0"
            max="1"
            step="0.001"
            defaultValue="0"
            aria-label="Moment of the play"
            onChange={(event) => playback.seek(Number(event.target.value))}
          />
          <button type="button" className="board-step board-slow" aria-pressed={slow} onClick={() => playback.setSlow(!slow)}>
            Slow motion
          </button>
        </div>
      ) : (
        <p className="board-hint">Add a step, move the players and the ball to where they end up, then press Play. A ball left with a player is a pass; in the goal, a shot.</p>
      )}
    </div>
  );
}
