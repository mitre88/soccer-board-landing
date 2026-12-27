import { notFound } from "next/navigation";
import { clubs } from "@/lib/academy";
import { Arrow, Download, Header, Shirt } from "@/components/academy/Shell";
import { exercises } from "@/lib/play/training";
import { sampleBoard } from "@/lib/play/samples";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return clubs.map(({ slug }) => ({ slug }));
}
async function findClub({ params }: Props) {
  const { slug } = await params;
  return clubs.find((c) => c.slug === slug) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const c = await findClub(props);
  const url = "/analisis/" + c.slug;
  const title = c.name + " · " + c.title + " | SoccerBoard";
  return {
    title,
    description: c.cue,
    alternates: { canonical: url },
    openGraph: { title, url, type: "article", description: c.cue, locale: "es_MX" },
    twitter: { title, description: c.cue },
  };
}
export default async function Reading(props: Props) {
  const c = await findClub(props);
  const next = clubs[(clubs.indexOf(c) + 1) % clubs.length];
  const sample = exercises.find((e) => e.id === c.slug)!;
  const drill = sampleBoard(sample);
  return (
    <main className="academy" lang="es">
      <Header />
      <article className="read-sb wrap">
        <a className="jump" href="/#grandes">
          ← Así juegan los grandes
        </a>
        <div className="byline">
          <Shirt club={c} />
          <div>
            <b>
              {c.name} · {c.shape}
            </b>
            <p>vs. {c.match}</p>
          </div>
        </div>
        <h1>{c.title}</h1>
        <p>{c.read}</p>
        <h2>Qué mirar</h2>
        <p>{c.cue}</p>
        <figure className="frames-sb">
          {[drill.steps[0], drill.steps.at(-1)!].map((frame, i) => (
            <div key={i}>
              <svg
                viewBox="0 0 350 234"
                role="img"
                aria-label={i ? "Posición final del ejercicio" : "Posición inicial del ejercicio"}
              >
                <rect width="350" height="234" fill="#087451" rx="12" />
                <path d="M12 12H338V222H12ZM175 12V222M12 54H63V180H12M338 54H287V180H338" fill="none" stroke="#91c5a7" />
                <circle cx="175" cy="117" r="28" fill="none" stroke="#91c5a7" />
                {(["away", "home"] as const).map((side) =>
                  frame[side].map(([x, y], j) => (
                    <circle
                      key={side + j}
                      cx={12 + y * 326}
                      cy={222 - x * 210}
                      r="7"
                      stroke="white"
                      strokeWidth="1.5"
                      fill={side === "home" ? "#164bc3" : "#c53825"}
                    />
                  )),
                )}
                <circle cx={12 + frame.ball[1] * 326} cy={222 - frame.ball[0] * 210} r="4" fill="white" stroke="black" />
              </svg>
              <figcaption>{i ? "Después" : "Antes"}</figcaption>
            </div>
          ))}
        </figure>
        <p className="caption-sb">
          Ejercicio inspirado en el partido. El equipo azul ataca hacia la derecha. Las posiciones son ilustrativas.
        </p>
        <a className="pill" href={"/pizarra#" + c.slug}>
          Simular en 3D <Arrow />
        </a>
        <h2>Cómo contrarrestarlo</h2>
        <p>{c.counter}</p>
        <h2>Llévalo al entrenamiento</h2>
        <p>{c.drill}</p>
        <a className="jump" href={c.source} target="_blank" rel="noopener noreferrer">
          Informe técnico de {c.source.includes("uefa.com") ? "UEFA" : "FIFA"} <Arrow diagonal />
        </a>
        <a className="next-club" href={"/analisis/" + next.slug}>
          Siguiente análisis · {next.name}
          <Arrow />
        </a>
      </article>
      <Download place={"lectura-" + c.slug} />
    </main>
  );
}
