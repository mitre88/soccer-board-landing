"use client";

import type { CameraName } from "@/lib/play/camera";
import { MoonIcon, SunIcon } from "./icons";

const spanish = { broadcast: "TV", behind: "Portería", ball: "Balón" };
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
  es,
  solid,
  onView,
  camera,
  onCamera,
  night,
  onNight,
  ready,
}: {
  es: boolean;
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
      <div className="board-switch" role="group" aria-label={es ? "Vista" : "View"}>
        {VIEWS.map((view) => (
          <button
            key={view.name}
            type="button"
            aria-pressed={solid === view.solid}
            onClick={() => solid !== view.solid && onView(view.solid)}
          >
            {es && !view.solid ? "2D" : view.name}
          </button>
        ))}
      </div>
      {solid ? (
        <>
          <div className="board-switch board-cameras" role="group" aria-label={es ? "Cámara" : "Camera"}>
            {CAMERAS.map(({ id, name, short }) => (
              <button
                key={id}
                type="button"
                disabled={!ready}
                aria-label={es ? spanish[id] : name}
                aria-pressed={camera === id}
                onClick={() => onCamera(id)}
              >
                <span className="board-long">{es ? spanish[id] : name}</span>
                <span className="board-short">{es ? spanish[id] : short}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="board-sky"
            disabled={!ready}
            aria-pressed={night}
            aria-label={es ? "Partido nocturno" : "Night match"}
            title={es ? (night ? "Día" : "Noche") : night ? "Play by day" : "Play at night"}
            onClick={() => onNight(!night)}
          >
            {night ? <MoonIcon /> : <SunIcon />}
          </button>
        </>
      ) : null}
    </div>
  );
}
