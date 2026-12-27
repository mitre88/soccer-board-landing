import type { Metadata } from "next";
import Board from "@/components/board/Board";
import Footer from "@/components/Footer";
import { GetApp } from "@/components/GetApp";
import Navbar from "@/components/Navbar";

const title = "Free 3D tactical board for soccer — Soccer Board";
const description =
  "Move 22 players and the ball, build a play step by step and watch it in 3D from the camera you choose. Free in your browser, with no account.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "https://soccer-board-landing.vercel.app/board" },
  openGraph: { title, description, url: "https://soccer-board-landing.vercel.app/board", type: "website" },
};

export default function BoardPage() {
  return (
    <main lang="en" className="relative overflow-x-clip">
      <Navbar />
      <section className="relative bg-surface">
        <div className="pointer-events-none absolute inset-0 bg-hero-gradient" />
        <div className="pointer-events-none absolute inset-0 dot-grid opacity-30" />
        <div className="relative mx-auto max-w-[1480px] px-4 pb-10 pt-20 sm:px-6 sm:pt-24 short:pb-3 short:pt-[76px]">
          <header className="mb-4 flex flex-col gap-1 sm:mb-6 lg:flex-row lg:items-end lg:justify-between lg:gap-10 short:sr-only">
            <h1 className="text-2xl font-black tracking-tight text-white sm:text-4xl">Free tactical board</h1>
            <p className="max-w-xl text-sm leading-relaxed text-white/70 sm:text-base lg:text-right">
              Drag the players and the ball, add a step for each moment of the play and watch it in 3D.
              <span className="hidden sm:inline"> Nothing to install and no account.</span>
            </p>
          </header>
          <Board />
        </div>
      </section>
      <GetApp place="board" />
      <Footer />
    </main>
  );
}
