"use client";

import { useEffect, useRef, useState } from "react";
import { PauseIcon, PlayIcon } from "@/components/board/icons";
import { preset } from "@/lib/play/camera";
import type { Rig } from "@/lib/play/camera";
import { SAMPLES, sampleBoard } from "@/lib/play/samples";
import { Timeline } from "@/lib/play/timeline";
import type { Stadium } from "@/lib/stadium/stadium";

/** Seconds the celebration stays before the play starts again. */
const REST = 1.2;
/** The moment of the play in the still picture, where the motion takes over. */
const START = 12.4;

const framing = (aspect: number): Rig => (aspect > 1 ? { ...preset("broadcast", aspect), azimuth: -76, elevation: 22 } : { ...preset("broadcast", aspect), azimuth: -118, elevation: 34, distance: 220 });
const shift = (aspect: number): readonly [number, number] => (aspect > 1.2 ? [0.2, -0.02] : [0, 0.2]);

/** The pitch behind the first words of the site: a still picture first, then the same play in motion. */
export default function Cover() {
  const host = useRef<HTMLDivElement | null>(null);
  const [stadium, setStadium] = useState<Stadium | null>(null);
  const [paused, setPaused] = useState(false);
  const halted = useRef(false);
  halted.current = paused;

  useEffect(() => {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    // The still picture is enough for whoever asked for less motion or less data.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || connection?.saveData) return;
    let gone = false;
    let made: Stadium | null = null;
    const open = async () => {
      const { Stadium } = await import("@/lib/stadium/stadium");
      if (gone || !host.current) return;
      const board = sampleBoard(SAMPLES[0]);
      const timeline = new Timeline(board.steps);
      let time = START;
      const opened = await Stadium.open(host.current, {
        labels: false,
        interactive: false,
        still: false,
        framing,
        shift,
        tick: (seconds) => {
          if (!halted.current) time += seconds;
          if (time > timeline.duration + REST) time = 0;
          return timeline.at(time);
        },
        onLost: () => {
          made?.close();
          setStadium(null);
        },
      });
      if (gone) return opened.close();
      made = opened;
      opened.setBoard(board);
      opened.setNight(true);
      opened.setCamera("ball");
      setStadium(opened);
    };
    // Words, links and pictures come first.
    const wait = window.setTimeout(() => open().catch(() => setStadium(null)), 600);
    return () => {
      gone = true;
      window.clearTimeout(wait);
      made?.close();
    };
  }, []);

  useEffect(() => {
    if (!stadium || !host.current) return;
    const observer = new IntersectionObserver(([entry]) => stadium.wake(entry.isIntersecting));
    observer.observe(host.current);
    return () => observer.disconnect();
  }, [stadium]);

  return (
    <>
      <div className="cover-pitch" aria-hidden="true">
        <picture>
          <source media="(max-aspect-ratio: 1/1)" srcSet="/3d/cover-tall.webp" />
          <img src="/3d/cover.webp" alt="" fetchPriority="high" />
        </picture>
        <div ref={host} data-ready={stadium ? "" : undefined} />
      </div>
      {stadium ? (
        <button type="button" className="cover-pause" aria-label={paused ? "Resume the play" : "Pause the play"} onClick={() => setPaused(!paused)}>
          {paused ? <PlayIcon /> : <PauseIcon />}
        </button>
      ) : null}
    </>
  );
}
