"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { FORMATIONS, lineup } from "@/lib/board/formations";
import type { FormationName, Point, TokenId } from "@/lib/board/state";
import { tokenPoint } from "@/lib/board/state";
import { SAMPLES, sampleBoard } from "@/lib/play/samples";
import { playNames } from "@/lib/play/training";
import { lessons, styles } from "@/lib/academy";
import { usePlayback } from "@/components/board/usePlayback";
import { Arrow } from "./Shell";

function Field() {
  return (
    <>
      <rect width="720" height="464" fill="#087451" />
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} x={i * 108} width="54" height="464" fill="#fff" opacity=".048" />
      ))}
      <g stroke="#d5ffdc" strokeOpacity=".57" strokeWidth="1.65" fill="none">
        <rect x="24" y="20" width="672" height="424" rx="1" />
        <path d="M360 20v424" />
        <circle cx="360" cy="232" r="57" />
        {[0, 1].map((i) => (
          <g key={i} transform={i ? "translate(720 0) scale(-1 1)" : undefined}>
            <path d="M24 106h105v252H24m0-183h36v114H24m105-104a57 57 0 0 1 0 94M24 209H12v46h12M38 20a14 14 0 0 1-14 14m0 396a14 14 0 0 1 14 14" />
            <circle cx="94" cy="232" r="2.8" fill="white" />
          </g>
        ))}
        <circle cx="360" cy="232" r="3" fill="white" />
      </g>
    </>
  );
}

const xy = ([x, y]: Point) => [24 + y * 672, 444 - x * 424];
export function Preview() {
  const [index, setIndex] = useState(0);
  const sample = SAMPLES[index];
  const board = useMemo(() => sampleBoard(sample), [sample]);
  const playback = usePlayback(board.steps, true);
  const range = useRef<HTMLInputElement>(null);
  useEffect(
    () =>
      playback.watch((value) => {
        if (range.current) range.current.value = String(value);
      }),
    [playback.watch],
  );
  const spot = (id: TokenId) => xy((playback.open ? playback.point(id) : null) ?? tokenPoint(board, id));
  const [ballX, by] = spot("ball");
  const bx = playback.open ? ballX : Math.min(702, ballX + 12);
  return (
    <div className="live-board">
      <div className="live-top">
        <span>
          <i /> Jugada de ejemplo
        </span>
        <select
          aria-label="Elegir jugada"
          value={index}
          onChange={(e) => {
            playback.stop();
            setIndex(Number(e.target.value));
            if (range.current) range.current.value = "0";
          }}
        >
          {SAMPLES.map((s, i) => (
            <option value={i} key={s.id}>
              {playNames[s.id]}
            </option>
          ))}
        </select>
      </div>
      <svg
        className="green-pitch"
        viewBox="0 0 720 464"
        role="img"
        aria-label={playNames[sample.id] + ". Los azules atacan hacia la derecha."}
      >
        <Field />
        <defs>
          <marker id="tip" viewBox="0 0 10 10" markerWidth="5" markerHeight="5" refX="8" refY="5" orient="auto">
            <path d="M0 0L10 5 0 10 2 5Z" fill="#ecff84" />
          </marker>
        </defs>
        {!playback.open &&
          board.steps.slice(1).map((s, i) => {
            const [u, v] = xy(board.steps[i].ball),
              [x, y] = xy(s.ball);
            const a = Math.atan2(y - v, x - u);
            return (
              <path
                key={i}
                d={`M${u} ${v} L${x - Math.cos(a) * 10} ${y - Math.sin(a) * 10}`}
                stroke="#ecff84"
                strokeWidth="3.5"
                strokeDasharray="8 6"
                markerEnd="url(#tip)"
              />
            );
          })}
        {(["home", "away"] as const).map((side) =>
          board[side].players.map((_, i) => {
            const [x, y] = spot(`${side}-${i}`);
            return (
              <g key={side + i} transform={`translate(${x},${y})`}>
                <circle cy="3" r="15" fill="#003424" opacity=".45" />
                <circle r="14" fill={side === "home" ? "#174fc6" : "#d64232"} stroke="white" strokeWidth="2.25" />
                <text textAnchor="middle" y="5" fontSize="14" fontWeight="800" fill="white">
                  {i + 1}
                </text>
              </g>
            );
          }),
        )}
        <circle cx={bx} cy={by} r="8" fill="white" stroke="#113626" strokeWidth="2.5" />
        <circle cx={bx} cy={by} r="3.4" fill="#113626" />
      </svg>
      <div className="live-controls">
        <button
          type="button"
          aria-label={playback.running ? "Pausar jugada" : "Reproducir jugada"}
          onClick={() => (playback.running ? playback.pause() : playback.start())}
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
            <path d={playback.running ? "M4 3h4v14H4zm8 0h4v14h-4z" : "M5 2 18 10 5 18Z"} />
          </svg>
        </button>
        <input
          type="range"
          ref={range}
          aria-label="Avance de la jugada"
          min="0"
          max="1"
          step=".001"
          defaultValue="0"
          onChange={(e) => playback.seek(Number(e.target.value))}
        />
        <a href={"/pizarra#" + sample.id}>
          Ver en 3D <Arrow diagonal />
        </a>
      </div>
    </div>
  );
}

export function Formations() {
  const [system, choose] = useState<FormationName>("4-3-3");
  const [title, description, risk, drill] = lessons[system];
  return (
    <section className="wrap block-sb" id="formaciones">
      <p className="mini">Laboratorio táctico</p>
      <h2>Elige tu formación</h2>
      <div className="picks" role="group" aria-label="Formación">
        {FORMATIONS.map((f) => (
          <button key={f} aria-pressed={system === f} onClick={() => choose(f)}>
            {f}
          </button>
        ))}
      </div>
      <div className="scheme-sb">
        <svg viewBox="0 0 720 464" aria-label={"Posiciones en " + system} role="img">
          <Field />
          {lineup(system, "home").map(({ point }, i) => {
            const [x, y] = xy([point[0], ((point[1] - 0.02) / 0.48) * 1.14]);
            return (
              <g key={i} transform={`translate(${x},${y})`} style={{ transition: "transform .35s ease-out" }}>
                <circle r="22" fill={i ? "white" : "#e6fa8a"} stroke="#154731" strokeWidth="2" />
                <text y="7" fontSize="20" fontWeight="800" textAnchor="middle" fill="#064d35">
                  {i + 1}
                </text>
              </g>
            );
          })}
        </svg>
        <div aria-live="polite">
          <h3>
            {system} · {title}
          </h3>
          <p>{description}</p>
          <p>
            <b>Riesgo.</b> {risk}
          </p>
          <p>
            <b>Ejercicio.</b> {drill}
          </p>
          <a href={"/pizarra#" + system} className="jump">
            Alinear con {system} <Arrow />
          </a>
        </div>
      </div>
    </section>
  );
}

export function Coach() {
  const [active, setActive] = useState(0);
  const [, question, title, method, tip, play] = styles[active];
  return (
    <section id="entrenar" className="wrap block-sb">
      <p className="mini">Cuaderno del entrenador</p>
      <h2>Estilos de juego y ejercicios</h2>
      <div className="tips-sb">
        <div className="coach-picks">
          {styles.map(([label], i) => (
            <button key={label} aria-pressed={active === i} onClick={() => setActive(i)}>
              {label}
              <Arrow />
            </button>
          ))}
        </div>
        <article aria-live="polite">
          <h3>{title}</h3>
          <p className="lead-sb">{question}</p>
          <p>{method}</p>
          <p>
            <b>Desde la banda.</b> {tip}
          </p>
          <a className="jump" href={"/pizarra#" + play}>
            Probar en la pizarra <Arrow />
          </a>
        </article>
      </div>
    </section>
  );
}
