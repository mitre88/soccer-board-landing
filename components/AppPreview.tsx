import Image from "next/image";

const screens = [
  { file: "01-ai-lineup", alt: "The coach suggests a 5-3-2 lineup, explains why and offers to apply it to the board" },
  { file: "02-analyze-setup", alt: "Three suggested adjustments, each with the player to move and an Apply button" },
  { file: "03-3d-board", alt: "The 3D-style board with both teams, seen from the Broadcast View camera" },
  { file: "04-formats", alt: "A new team: Football 11, Football 7 or Futsal, its colours and its formation" },
  { file: "05-draw-and-zoom", alt: "The top-down board with two arrows and a zone drawn over the players" },
];

export default function AppPreview() {
  return (
    <section className="py-24 bg-gradient-to-b from-surface to-surface-card overflow-hidden">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-14 px-6">
          <span className="text-pitch-bright text-sm font-semibold uppercase tracking-widest">
            App Preview
          </span>
          <h2 className="text-4xl sm:text-5xl font-black text-white mt-3 tracking-tight">
            Designed for the pitch
          </h2>
          <p className="text-white/60 text-lg mt-4 max-w-lg mx-auto">
            Screens from the app, as they appear on the App Store.
          </p>
        </div>

        {/* The screenshots of the listing: a row on a desk, a strip to swipe on a phone */}
        <ul
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-4 lg:grid lg:grid-cols-5 lg:gap-5 lg:overflow-visible lg:pb-0"
          aria-label="Screenshots of the app"
          tabIndex={0}
        >
          {screens.map((screen) => (
            <li key={screen.file} className="w-[68vw] max-w-[280px] shrink-0 snap-center lg:w-auto lg:max-w-none">
              <Image
                src={`/app/shots/${screen.file}.webp`}
                alt={screen.alt}
                width={598}
                height={1300}
                unoptimized
                loading="lazy"
                className="h-auto w-full rounded-2xl border border-white/10"
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
