"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppStoreBadge } from "./AppStoreBadge";
import PitchSVG from "./ui/PitchSVG";

const particles = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  left: `${Math.random() * 100}%`,
  size: `${Math.random() * 4 + 2}px`,
  duration: `${Math.random() * 15 + 10}s`,
  delay: `${Math.random() * 10}s`,
}));

export default function Hero() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-surface">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-pitch-gradient" />

      {/* Radial glow */}
      <div className="absolute inset-0 bg-hero-gradient" />

      {/* Dot grid */}
      <div className="absolute inset-0 dot-grid opacity-40" />

      {/* Floating particles */}
      {mounted &&
        particles.map((p) => (
          <div
            key={p.id}
            className="particle"
            style={{
              left: p.left,
              width: p.size,
              height: p.size,
              animationDuration: p.duration,
              animationDelay: p.delay,
            }}
          />
        ))}

      {/* Content */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 pt-28 pb-16 flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
        {/* Left: Text */}
        <div className="flex-1 text-center lg:text-left">
          {/* Badge */}
          <div className="hero-rise inline-flex items-center gap-2 bg-pitch/20 border border-pitch/40 rounded-full px-4 py-1.5 mb-6">
            <span className="w-2 h-2 shrink-0 rounded-full bg-pitch-bright animate-pulse" />
            <span className="text-pitch-bright text-xs font-semibold uppercase tracking-widest">
              AI coach that runs on your iPhone
            </span>
          </div>

          {/* Main headline */}
          <h1
            className="hero-rise text-5xl sm:text-6xl lg:text-7xl font-black text-white leading-none tracking-tight mb-6"
            style={{ animationDelay: "0.1s" }}
          >
            Command
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-pitch-light via-electric to-electric-light">
              the Pitch.
            </span>
          </h1>

          {/* Subheadline */}
          <p
            className="hero-rise text-lg sm:text-xl text-white/70 max-w-lg mx-auto lg:mx-0 mb-8 leading-relaxed"
            style={{ animationDelay: "0.2s" }}
          >
            A tactical board for soccer coaches, with an AI coach that works on your iPhone, privately and offline. Try the
            board right here, free.
          </p>

          {/* CTAs */}
          <div
            className="hero-rise flex flex-col sm:flex-row items-center gap-4 justify-center lg:justify-start"
            style={{ animationDelay: "0.3s" }}
          >
            <Link
              href="/board"
              className="group inline-flex h-14 items-center gap-3 whitespace-nowrap rounded-full bg-electric-deep pl-7 pr-6 text-base font-bold text-white transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-electric-deeper hover:shadow-lg hover:shadow-electric/40 active:translate-y-0"
            >
              Open the free board
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-1"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
            <AppStoreBadge place="hero" height={56} />
          </div>

          {/* What the app covers */}
          <p
            className="hero-rise mt-10 pt-8 border-t border-white/10 text-sm leading-relaxed text-white/60"
            style={{ animationDelay: "0.4s", textWrap: "balance" }}
          >
            11-a-side, 7-a-side and futsal
            <span className="mx-2.5 text-white/30" aria-hidden="true">
              /
            </span>
            5 languages
            <span className="mx-2.5 text-white/30" aria-hidden="true">
              /
            </span>
            Pay once, no in-app purchases
          </p>
        </div>

        {/* Right: the free board, one tap away */}
        <div className="hero-rise flex-1 w-full max-w-xl" style={{ animationDelay: "0.4s" }}>
          <Link href="/board" className="group relative block" aria-label="Open the free tactical board">
            {/* Glow behind pitch */}
            <div className="absolute inset-0 rounded-2xl bg-pitch/30 blur-3xl scale-90" />

            {/* Pitch card */}
            <div className="relative rounded-2xl overflow-hidden border border-pitch/40 shadow-2xl shadow-pitch/20 transition-transform duration-300 ease-out group-hover:-translate-y-1">
              <PitchSVG />

              <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-black/70 px-4 py-3">
                <p className="text-left text-sm leading-snug text-white">
                  <span className="font-bold">Free board.</span>{" "}
                  <span className="text-white/75">Drag the players, draw the runs.</span>
                </p>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-electric-light">
                  Open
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
                </span>
              </div>
            </div>
          </Link>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 hidden sm:flex flex-col items-center gap-2 animate-bounce-slow">
        <span className="text-white/30 text-xs uppercase tracking-widest">Scroll</span>
        <div className="w-px h-8 bg-gradient-to-b from-white/30 to-transparent" />
      </div>
    </section>
  );
}
