import Image from "next/image";
import Link from "next/link";
import { SAMPLES } from "@/lib/play/samples";

const TEXT: Record<string, { text: string; alt: string }> = {
  "wing-cross": {
    text: "Switch the ball, overlap on the left and finish the cross at the far side of the goal.",
    alt: "The left back about to cross from the corner of the pitch while two forwards run into the area, by day",
  },
  "through-ball": {
    text: "Draw the centre-backs in, then play the striker into the gap between them.",
    alt: "The striker running through the middle of the defence towards the goalkeeper, under floodlights",
  },
  corner: {
    text: "A near-post run drags two defenders and the ball is headed on.",
    alt: "A corner kick seen from behind the goal, with both teams crowding the area",
  },
};

/** What the free board does now: plays by steps, on a 3D pitch. */
export default function PlaysSection() {
  return (
    <section id="plays" className="bg-surface py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="text-4xl font-black tracking-tight text-white sm:text-5xl">Move them once. Watch the whole play.</h2>
          <p className="mt-5 text-lg leading-relaxed text-white/75">
            Place your players for each step and leave the ball where it should go. The board works out the runs, the passes, the shot and the
            goalkeeper&rsquo;s dive, and plays it on a 3D pitch from the camera you choose.
          </p>
        </div>
        <ul className="mt-12 grid gap-x-6 gap-y-10 lg:grid-cols-3">
          {SAMPLES.map(({ id, name }) => (
            <li key={id}>
              <Link href={`/board#${id}`} className="group block">
                <Image
                  src={`/3d/play-${id}.webp`}
                  alt={TEXT[id].alt}
                  width={1200}
                  height={800}
                  unoptimized
                  className="aspect-[3/2] w-full rounded-2xl object-cover transition-[filter] duration-200 group-hover:brightness-110"
                />
                <h3 className="mt-4 text-xl font-bold text-white underline-offset-4 group-hover:underline">{name}</h3>
                <p className="mt-1.5 text-base leading-relaxed text-white/75">{TEXT[id].text}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
