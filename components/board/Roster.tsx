"use client";
import { useEffect, useState } from "react";
import type { Side } from "@/lib/board/state";
type Roster = Record<string, string>;
const key = "soccerboard.names.v1";

export function useRoster() {
  const [names, setNames] = useState<Roster>({});
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    try {
      const data = JSON.parse(localStorage.getItem(key) ?? "{}");
      const clean: Roster = {};
      for (const [id, value] of Object.entries(data)) {
        if (/^(home|away)(-(\d|10))?$/.test(id) && typeof value === "string") clean[id] = value.slice(0, 22);
      }
      setNames(clean);
    } catch {
      setUnavailable(true);
    }
  }, []);
  function rename(id: string, value: string) {
    const next = { ...names, [id]: value };
    setNames(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      setUnavailable(true);
    }
  }
  return { names, rename, unavailable };
}

export function RosterEditor({ names, rename, unavailable, es }: { es: boolean } & ReturnType<typeof useRoster>) {
  const [side, setSide] = useState<Side>("home");
  return (
    <details className="roster-sb">
      <summary>{es ? "Editar equipos y nombres" : "Edit squads and names"}</summary>
      <div className="roster-tabs">
        {(["home", "away"] as const).map((id) => (
          <button key={id} type="button" className="board-chip" aria-pressed={side === id} onClick={() => setSide(id)}>
            {id === "home" ? (es ? "Local" : "Home") : es ? "Visitante" : "Away"}
          </button>
        ))}
      </div>
      <label>
        {es ? "Equipo" : "Team"}
        <input
          value={names[side] ?? ""}
          maxLength={22}
          placeholder={es ? "Nombre del equipo" : "Team name"}
          onChange={(e) => rename(side, e.target.value)}
        />
      </label>
      {Array.from({ length: 11 }, (_, i) => {
        const id = side + "-" + i;
        return (
          <label key={id}>
            {i + 1}
            <input
              maxLength={14}
              value={names[id] ?? ""}
              placeholder={es ? "Jugador" : "Player"}
              onChange={(e) => rename(id, e.target.value)}
            />
          </label>
        );
      })}
      <small>
        {es
          ? "Los nombres se muestran en la vista 2D. La vista 3D y la imagen exportada usan dorsales."
          : "Names appear in 2D. 3D and exported images use numbers."}
      </small>
      {unavailable && (
        <p role="alert">{es ? "Los nombres no se guardarán en este navegador." : "Names will not be saved in this browser."}</p>
      )}
    </details>
  );
}
