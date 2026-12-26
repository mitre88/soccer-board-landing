"use client";

import type { CameraName } from "@/lib/play/camera";
import { MoonIcon, SunIcon } from "./icons";

const VIEWS: { solid: boolean; name: string }[] = [
  { solid: false, name: "Flat" },
  { solid: true, name: "3D" },
];
const CAMERAS: { id: CameraName; name: string; short: string }[] = [
  { id: "broadcast", name: "Broadcast", short: "TV" },
  { id: "behind", name: "Behind the goal", short: "Goal" },
  { id: "ball", name: "Follow the ball", short: "Ball" },
];

/** Above the pitch: flat or 3D and, in 3D, the camera and the time of day. */
export function ViewBar({
  solid,
  onView,
  camera,
  onCamera,
  night,
  onNight,
  ready,
}: {
  solid: boolean;
  onView: (solid: boolean) => void;
  camera: CameraName;
  onCamera: (camera: CameraName) => void;
  night: boolean;
  onNight: (night: boolean) => void;
  ready: boolean;
}) {
  return (
    <div className="board-views">
      <div className="board-switch" role="group" aria-label="View">
        {VIEWS.map((view) => (
          <button key={view.name} type="button" aria-pressed={solid === view.solid} onClick={() => solid !== view.solid && onView(view.solid)}>
            {view.name}
          </button>
        ))}
      </div>
      {solid ? (
        <>
          <div className="board-switch board-cameras" role="group" aria-label="Camera">
            {CAMERAS.map(({ id, name, short }) => (
              <button key={id} type="button" disabled={!ready} aria-label={name} aria-pressed={camera === id} onClick={() => onCamera(id)}>
                <span className="board-long">{name}</span>
                <span className="board-short">{short}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="board-sky"
            disabled={!ready}
            aria-pressed={night}
            aria-label="Night match"
            title={night ? "Play by day" : "Play at night"}
            onClick={() => onNight(!night)}
          >
            {night ? <MoonIcon /> : <SunIcon />}
          </button>
        </>
      ) : null}
    </div>
  );
}
