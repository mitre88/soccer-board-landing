import Link from "next/link";
import { AppStoreBadge } from "./AppStoreBadge";
import Cover from "./Cover";

export default function Hero() {
  return (
    <section className="cover">
      <Cover />
      <div className="mx-auto w-full max-w-7xl px-4 pb-20 pt-[46svh] sm:px-6 lg:py-32 short:pb-6 short:pt-20">
        <div className="max-w-xl">
          <h1 className="hero-rise text-5xl font-black leading-none tracking-tight text-white sm:text-6xl lg:text-7xl short:text-4xl">Command the pitch.</h1>
          <p className="hero-rise mt-5 text-lg leading-relaxed text-white/85 sm:text-xl short:mt-3 short:text-base" style={{ animationDelay: "0.08s" }}>
            Build a play step by step and watch it in 3D, free in your browser. The app adds an AI coach that works on your iPhone, privately and
            offline.
          </p>
          <div className="hero-rise mt-8 flex flex-wrap short:mt-5 items-center gap-4" style={{ animationDelay: "0.16s" }}>
            <Link
              href="/board#3d"
              className="inline-flex h-14 items-center whitespace-nowrap rounded-full bg-electric-deep px-7 text-base font-bold text-white transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-electric-deeper active:translate-y-0"
            >
              Open the free board
            </Link>
            <AppStoreBadge place="hero" height={56} />
          </div>
          <p className="hero-rise mt-8 text-sm leading-relaxed text-white/75 short:mt-4" style={{ animationDelay: "0.24s" }}>
            The app covers 11-a-side, 7-a-side and futsal, in 5 languages. Pay once, no in-app purchases.
          </p>
        </div>
      </div>
    </section>
  );
}
