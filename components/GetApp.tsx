import Image from "next/image";
import Link from "next/link";
import { appName, listing } from "@/lib/appStore";
import { AppStoreBadge } from "./AppStoreBadge";

const adds = [
  {
    title: "An AI coach on your iPhone",
    text: "Tell it your plan with quick options such as High press, or in your own words. It builds your lineup and suggests up to 3 adjustments, each applied with one tap. Private and offline.",
  },
  {
    title: "A 3D-style board",
    text: "Player tokens with volume, light and shadow, and two cameras that show the whole pitch in perspective: Broadcast View and Behind the Goal.",
  },
  {
    title: "Teams and setups that stay",
    text: "Set up your teams and save your setups: each one remembers where every player stands. For 11-a-side, 7-a-side and futsal.",
  },
  {
    title: "More ways to draw",
    text: "Curves and zones next to the arrows, pinch to zoom, undo and redo, and a photo of your own field.",
  },
];

/** What the iPhone and iPad app adds to the free board, with the App Store badge and, on a desk, the QR. */
export function GetApp({ place, boardLink = false }: { place: string; boardLink?: boolean }) {
  return (
    <section id="app" aria-labelledby="get-app-title" className="relative bg-surface px-4 py-16 sm:px-6 sm:py-24">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl border border-electric/30 bg-gradient-to-br from-electric/20 to-surface-card shadow-2xl shadow-electric/10">
        <div className="grid gap-10 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-14 lg:p-14">
          <div className="min-w-0">
            <p className="text-sm font-semibold uppercase tracking-widest text-electric-light">The app</p>
            <h2 id="get-app-title" className="mt-3 max-w-xl text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl" style={{ textWrap: "balance" }}>
              The board is the free part. The coach is in the app.
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
              {appName} for iPhone and iPad starts where this page stops.
            </p>
            <dl className="mt-8 grid max-w-2xl gap-x-10 gap-y-7 sm:grid-cols-2">
              {adds.map((item) => (
                <div key={item.title}>
                  <dt className="font-bold text-white">{item.title}</dt>
                  <dd className="mt-1.5 text-[15px] leading-relaxed text-white/70">{item.text}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
              <AppStoreBadge place={`${place}-badge`} height={54} />
              {boardLink ? (
                <Link
                  href="/board"
                  className="inline-flex h-[54px] items-center rounded-full border border-white/20 bg-white/10 px-6 text-sm font-semibold text-white transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-white/15"
                >
                  Open the free board
                </Link>
              ) : null}
              <p className="basis-full text-sm leading-relaxed text-white/70 sm:basis-auto">
                Pay once. No in-app purchases.
                <br />
                Requires iOS {listing.minimumOS} or later.
              </p>
            </div>
          </div>

          <div className="flex items-end justify-center gap-6 lg:flex-col lg:items-center lg:justify-start">
            <Image
              src="/app/shots/03-3d-board.webp"
              alt="The 3D-style board of the app on an iPhone, seen from the Broadcast View camera"
              width={598}
              height={1300}
              unoptimized
              className="h-auto w-[min(62vw,240px)] rounded-2xl border border-white/10 lg:w-[250px]"
            />
            <div className="hidden flex-col items-center gap-3 md:flex lg:flex-row lg:gap-4">
              <div className="rounded-xl bg-white p-2.5">
                <Image src="/app/qr.svg" alt={`QR code that opens ${appName} on the App Store`} width={135} height={135} className="max-w-none" unoptimized />
              </div>
              <p className="max-w-[9rem] text-center text-sm leading-snug text-white/70 lg:text-left">Scan it with your iPhone camera</p>
            </div>
          </div>
        </div>
        <p className="border-t border-white/10 px-6 py-4 text-[13px] leading-relaxed text-white/60 sm:px-10 lg:px-14">
          The on-device AI needs a compatible iPhone or iPad, with on-device AI turned on in Settings and a supported language. Without it the coach
          still works, with rule-based suggestions.
        </p>
      </div>
    </section>
  );
}
