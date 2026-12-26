"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

interface Feature {
  id: string;
  badge: string;
  badgeColor: string;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
  note?: string;
  link?: { label: string; href: string };
  visual: ReactNode;
  align: "left" | "right";
}

function MiniPitch({ id }: { id: string }) {
  return (
  <svg viewBox="0 0 320 200" className="w-full h-full">
    <rect width="320" height="200" fill="#1B5E20" />
    {[0, 1, 2, 3].map((i) => (
      <rect key={i} x={i * 80} y="0" width="40" height="200" fill="rgba(0,0,0,0.06)" />
    ))}
    <rect x="10" y="10" width="300" height="180" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" fill="none" />
    <line x1="160" y1="10" x2="160" y2="190" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" />
    <circle cx="160" cy="100" r="32" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" fill="none" />
    {[[35, 100], [100, 45], [100, 80], [100, 120], [100, 155], [160, 65], [160, 100], [160, 135], [220, 55], [220, 100], [220, 145]].map(([cx, cy], i) => (
      <g key={i}>
        <circle cx={cx} cy={cy} r="9" fill={i === 0 ? "#F4F6F4" : "#1565C0"} stroke={i === 0 ? "#1565C0" : "white"} strokeWidth="1.5" />
        <text x={cx} y={cy + 3} textAnchor="middle" fill={i === 0 ? "#1565C0" : "white"} fontSize="8" fontWeight="bold">
          {i + 1}
        </text>
      </g>
    ))}
    <path d="M220 55 Q250 45 270 55" stroke="rgba(100,181,246,0.9)" strokeWidth="2" fill="none" markerEnd={`url(#${id}-blue)`} />
    <path d="M220 100 Q240 90 260 85" stroke="rgba(255,213,79,0.9)" strokeWidth="2" fill="none" markerEnd={`url(#${id}-yellow)`} />
    <defs>
      <marker id={`${id}-blue`} markerWidth="6" markerHeight="5" refX="6" refY="2.5" orient="auto">
        <polygon points="0 0, 6 2.5, 0 5" fill="rgba(100,181,246,0.9)" />
      </marker>
      <marker id={`${id}-yellow`} markerWidth="6" markerHeight="5" refX="6" refY="2.5" orient="auto">
        <polygon points="0 0, 6 2.5, 0 5" fill="rgba(255,213,79,0.9)" />
      </marker>
    </defs>
  </svg>
);
}

const features: Feature[] = [
  {
    id: "tactical-board",
    badge: "The board",
    badgeColor: "bg-pitch/20 text-pitch-bright border-pitch/40",
    title: "Draw. Plan. Win.",
    subtitle: "Tactical Board",
    description:
      "Draw arrows, curves and zones on the pitch, drag your players into place and pinch to zoom. Undo and redo cover both drawings and player moves.",
    highlights: ["Arrows, curves and zones", "Drag players", "Pinch to zoom", "Undo and redo"],
    link: { label: "Try the free board in your browser", href: "/board" },
    visual: (
      <div className="w-full h-56 rounded-xl overflow-hidden relative bg-pitch-dark">
        <MiniPitch id="flat" />
        <div className="absolute inset-0 bg-gradient-to-t from-surface-card/80 to-transparent" />
      </div>
    ),
    align: "left",
  },
  {
    id: "ai-coach",
    badge: "On-device AI",
    badgeColor: "bg-electric/20 text-electric-light border-electric/40",
    title: "Intelligence Meets Instinct",
    subtitle: "AI Coach",
    description:
      "Tell the coach your plan with quick options or in your own words. The tactics engine picks the formation that fits and places each player by position, and the on-device AI explains why. One tap applies it to the board.",
    highlights: ["Build my lineup", "Up to 3 one-tap adjustments", "Private and offline", "Width, gaps and overloads"],
    note: "The on-device AI needs a compatible iPhone or iPad, with on-device AI turned on in Settings and a supported language. Without it the coach still works, with rule-based suggestions.",
    visual: (
      <div className="w-full h-56 rounded-xl overflow-hidden relative bg-surface-card border border-electric/20">
        <div className="absolute inset-0 flex flex-col justify-center gap-4 p-6">
          <p className="text-white/70 text-xs font-semibold uppercase tracking-widest">Your plan</p>
          <div className="flex flex-wrap gap-2">
            {["Defend lead", "Protect left", "High press"].map((plan, i) => (
              <span
                key={plan}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold ${
                  i === 2 ? "border-electric-light bg-electric/25 text-white" : "border-white/15 bg-white/5 text-white/80"
                }`}
              >
                {plan}
              </span>
            ))}
          </div>
          <p className="rounded-lg border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white/60">
            Or describe the match in your own words
          </p>
          <span className="self-start rounded-full bg-electric-deep px-4 py-2 text-sm font-bold text-white">Apply to board</span>
        </div>
      </div>
    ),
    align: "right",
  },
  {
    id: "board-3d",
    badge: "Two cameras",
    badgeColor: "bg-purple-500/20 text-purple-300 border-purple-500/40",
    title: "See the Whole Pitch in Perspective.",
    subtitle: "3D-Style Board",
    description:
      "Player tokens with volume, light and shadow, on a pitch with depth. Switch to Broadcast View or Behind the Goal to see the whole pitch in perspective.",
    highlights: ["Tokens with volume", "Light and shadow", "Broadcast View", "Behind the Goal"],
    visual: (
      <div className="w-full h-56 rounded-xl overflow-hidden relative border border-purple-500/20 bg-gradient-to-b from-surface-card to-surface" style={{ perspective: "700px" }}>
        <div
          className="absolute left-1/2 top-1/2 w-[78%] overflow-hidden rounded-md shadow-2xl shadow-black"
          style={{ aspectRatio: "320 / 200", transform: "translate(-50%, -46%) rotateX(52deg) rotateZ(-14deg)" }}
        >
          <MiniPitch id="tilted" />
        </div>
      </div>
    ),
    align: "left",
  },
  {
    id: "team-management",
    badge: "Teams and setups",
    badgeColor: "bg-orange-500/20 text-orange-300 border-orange-500/40",
    title: "Your Squad, Organized.",
    subtitle: "Built for Every Squad",
    description:
      "Pick your team and format: 11-a-side, 7-a-side or futsal. New teams start with a full squad, and saved setups remember where every player stands. Add a photo of your field and remove it whenever you want.",
    highlights: ["11-a-side, 7-a-side, futsal", "Full squad from the start", "Saved setups", "Photo of your field"],
    visual: (
      <div className="w-full h-56 rounded-xl overflow-hidden relative bg-surface-card border border-orange-500/20 p-4">
        <div className="grid grid-cols-3 gap-2 h-full">
          {[
            { name: "Diego", pos: "GK", num: 1 },
            { name: "Iván", pos: "DEF", num: 2 },
            { name: "Andrés", pos: "DEF", num: 3 },
            { name: "Mateo", pos: "DEF", num: 4 },
            { name: "Santiago", pos: "MID", num: 6 },
            { name: "Gael", pos: "FWD", num: 9 },
          ].map((p) => (
            <div key={p.name} className="bg-white/5 rounded-lg p-2 flex flex-col items-center justify-center border border-white/5">
              <div
                className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs font-black mb-1 ${
                  p.num === 1 ? "border-kit-home bg-kit-keeper text-kit-home" : "border-white/40 bg-kit-home text-white"
                }`}
              >
                {p.num}
              </div>
              <p className="text-white text-xs font-semibold leading-tight truncate w-full text-center">{p.name}</p>
              <span className="text-white/60 text-xs">{p.pos}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    align: "right",
  },
];

export default function FeatureSection() {
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
          }
        });
      },
      { threshold: 0.15 }
    );

    refs.current.forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="features"
      className="py-24 bg-gradient-to-b from-surface to-surface-card"
    >
      <div className="max-w-7xl mx-auto px-6">
        {/* Section header */}
        <div className="text-center mb-20">
          <span className="text-pitch-bright text-sm font-semibold uppercase tracking-widest">
            Features
          </span>
          <h2 className="text-4xl sm:text-5xl font-black text-white mt-3 tracking-tight">
            Everything a winning coach needs
          </h2>
          <p className="text-white/60 text-lg mt-4 max-w-xl mx-auto">
            Built for the sideline. Refined for the championship.
          </p>
        </div>

        {/* Feature blocks */}
        <div className="space-y-24">
          {features.map((feature, i) => (
            <div
              key={feature.id}
              id={feature.id}
              ref={(el) => { refs.current[i] = el; }}
              className={`section-reveal flex flex-col ${
                feature.align === "right"
                  ? "lg:flex-row-reverse"
                  : "lg:flex-row"
              } gap-12 items-center`}
            >
              {/* Visual side */}
              <div className="flex-1 w-full max-w-lg mx-auto lg:mx-0">
                <div className="relative">
                  <div className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-pitch/10 to-transparent" />
                  {feature.visual}
                </div>
              </div>

              {/* Text side */}
              <div className="flex-1">
                {/* Badge */}
                <span
                  className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border mb-4 ${feature.badgeColor}`}
                >
                  {feature.badge}
                </span>

                <p className="text-white/60 text-sm uppercase tracking-widest mb-2">
                  {feature.subtitle}
                </p>
                <h3 className="text-3xl sm:text-4xl font-black text-white leading-tight mb-4 tracking-tight">
                  {feature.title}
                </h3>
                <p className="text-white/70 text-lg leading-relaxed mb-8">
                  {feature.description}
                </p>

                {/* Highlights */}
                <ul className="grid grid-cols-2 gap-3">
                  {feature.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2.5">
                      <div className="w-5 h-5 rounded-full bg-pitch/30 flex items-center justify-center flex-shrink-0">
                        <svg
                          className="w-3 h-3 text-pitch-bright"
                          fill="currentColor"
                          viewBox="0 0 16 16"
                          aria-hidden="true"
                        >
                          <path d="M13.5 2L6 9.5 2.5 6 1 7.5l5 5 9-9z" />
                        </svg>
                      </div>
                      <span className="text-white/70 text-sm">{h}</span>
                    </li>
                  ))}
                </ul>

                {feature.note ? (
                  <p className="mt-6 text-sm leading-relaxed text-white/60">{feature.note}</p>
                ) : null}

                {feature.link ? (
                  <Link
                    href={feature.link.href}
                    className="group mt-8 inline-flex items-center gap-2 text-base font-semibold text-electric-light hover:text-white transition-colors duration-200"
                  >
                    {feature.link.label}
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                    >
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </Link>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
