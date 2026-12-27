import { Arrow, Download, Header, Shirt } from "@/components/academy/Shell";
import { Coach, Formations, Preview } from "@/components/academy/Training";
import { clubs } from "@/lib/academy";

const title = "SoccerBoard · Pizarra táctica de fútbol y simulador 3D";
const description =
  "Arma alineaciones, simula jugadas y entrena con ejercicios inspirados en el fútbol de élite. Pizarra gratuita en el navegador y app para iOS.";
export const metadata = {
  title,
  description,
  alternates: { canonical: "/", languages: { es: "/", en: "/en" } },
  openGraph: { title, description, url: "/", locale: "es_MX", images: ["/og-image.jpg"] },
  twitter: { title, description },
};

export default function Home() {
  return (
    <main className="academy" lang="es">
      <Header />
      <div className="wrap intro-sb">
        <div className="intro-text">
          <p className="mini">
            <span className="stripe" /> Fútbol · Pizarra táctica
          </p>
          <h1>
            Lee el juego.
            <br />
            <em>Diseña la jugada.</em>
          </h1>
          <p>
            Arma tu once, ensaya movimientos en 3D y descubre cómo resuelven los grandes equipos las mismas situaciones que ves en
            tu cancha.
          </p>
          <div className="actions-sb">
            <a className="pill" href="/pizarra">
              Abrir pizarra <Arrow />
            </a>
            <a className="quiet" href="#formaciones">
              Ver formaciones
            </a>
          </div>
          <small>Gratis en tu navegador · Sin registro</small>
        </div>
        <Preview />
      </div>
      <section id="grandes" className="teams-sb">
        <div className="wrap">
          <p className="mini">Análisis de partidos</p>
          <h2>Así juegan los grandes</h2>
          <p>Una decisión táctica por partido. Lee la jugada y pruébala con tu equipo.</p>
          <div className="club-grid">
            {clubs.map((c) => (
              <a key={c.slug} href={"/analisis/" + c.slug}>
                <Shirt club={c} />
                <div>
                  <small>{c.name}</small>
                  <h3>{c.title}</h3>
                  <p>
                    {c.shape} <span>·</span> {c.match.split(" · ")[0]}
                  </p>
                </div>
                <Arrow diagonal />
              </a>
            ))}
          </div>
        </div>
      </section>
      <Formations />
      <section id="simulaciones" className="wrap block-sb">
        <p className="mini">Simulador 3D</p>
        <h2>Juega la acción desde otro ángulo</h2>
        <div className="plays-sb">
          {[
            ["wing-cross", "Centro desde la banda", "Sigue al lateral que dobla y busca al rematador."],
            ["through-ball", "Pase filtrado", "Pausa al soltar el pase y comprueba la posición del punta."],
            ["corner", "Córner al primer palo", "Cambia a la cámara de portería para ver la carrera."],
          ].map(([id, label, copy]) => (
            <a href={"/pizarra#" + id} key={id}>
              <div>
                <img loading="lazy" src={"/3d/play-" + id + ".webp"} alt="" width="720" height="405" />
                <span aria-hidden="true">▶</span>
              </div>
              <h3>
                {label}
                <Arrow diagonal />
              </h3>
              <p>{copy}</p>
            </a>
          ))}
        </div>
      </section>
      <Coach />
      <Download place="academia" />
    </main>
  );
}
