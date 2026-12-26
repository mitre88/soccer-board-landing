import Link from "next/link";
import FormationDots from "./ui/FormationDots";

export default function FormationShowcase() {
  return (
    <section
      id="formations"
      className="py-24 bg-gradient-to-b from-surface-card to-surface relative overflow-hidden"
    >
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-pitch/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-5xl mx-auto px-6 relative z-10">
        {/* Header */}
        <div className="text-center mb-16">
          <span className="text-pitch-bright text-sm font-semibold uppercase tracking-widest">
            Formations
          </span>
          <h2 className="text-4xl sm:text-5xl font-black text-white mt-3 tracking-tight">
            Every system at your fingertips
          </h2>
          <p className="text-white/60 text-lg mt-4 max-w-lg mx-auto">
            Switch between formations and watch your players move to their
            new positions.
          </p>
        </div>

        {/* Interactive formation showcase */}
        <div className="bg-surface-card rounded-3xl border border-white/5 p-8 shadow-2xl">
          <FormationDots />
        </div>

        {/* Formation cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-10">
          {[
            {
              formation: "4-4-2",
              style: "Classic & Balanced",
              description:
                "Two banks of four with two strikers. Excellent defensive shape and wide coverage.",
              color: "from-blue-900/40 to-blue-950/20 border-blue-600/30",
              badge: "Two banks of four",
            },
            {
              formation: "4-3-3",
              style: "Attack-Minded",
              description:
                "Three forwards create width and overload. Ideal for high-possession teams.",
              color: "from-purple-900/40 to-purple-950/20 border-purple-600/30",
              badge: "Front three",
            },
            {
              formation: "3-5-2",
              style: "Dominant Midfield",
              description:
                "Five midfielders control the center. Wing-backs provide attacking width.",
              color: "from-red-900/40 to-red-950/20 border-red-600/30",
              badge: "Wing-backs",
            },
          ].map((card) => (
            <div
              key={card.formation}
              className={`bg-gradient-to-br ${card.color} rounded-2xl p-6 border`}
            >
              <div className="flex items-start justify-between mb-3">
                <span className="text-2xl font-black text-white">
                  {card.formation}
                </span>
                <span className="text-xs font-semibold bg-white/10 rounded-full px-2.5 py-1 text-white/60">
                  {card.badge}
                </span>
              </div>
              <p className="text-white/60 text-xs uppercase tracking-wider mb-2">
                {card.style}
              </p>
              <p className="text-white/70 text-sm leading-relaxed">
                {card.description}
              </p>
            </div>
          ))}
        </div>

        {/* The rest of the presets, and where to try them */}
        <div className="text-center mt-10">
          <p className="text-white/60 text-sm">
            Also 4-2-3-1, 5-3-2 and 3-4-3. The app adds 7-a-side and futsal.
          </p>
          <Link
            href="/board"
            className="group mt-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-white/15"
          >
            Try all six on the free board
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
        </div>
      </div>
    </section>
  );
}
