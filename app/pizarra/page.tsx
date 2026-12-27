import { Header, Download } from "@/components/academy/Shell";
import Board from "@/components/board/Board";

const title = "Pizarra de fútbol 3D · SoccerBoard";
const description =
  "Elige dos formaciones, pon nombre a tus jugadores y ensaya jugadas en 2D o 3D. Guarda el resultado como imagen.";
export const metadata = {
  title,
  description,
  alternates: { canonical: "/pizarra", languages: { es: "/pizarra", en: "/board" } },
  openGraph: { title, description, url: "/pizarra", locale: "es_MX" },
  twitter: { title, description },
};

export default function Page() {
  return (
    <main className="academy" lang="es">
      <Header />
      <section className="chalkboard">
        <div className="board-wrap">
          <div className="workspace-title">
            <h1>Pizarra táctica</h1>
            <p>Arrastra las fichas y el balón. Añade un paso y muévelos al destino, o carga una jugada de ejemplo.</p>
          </div>
          <Board es />
        </div>
      </section>
      <Download place="pizarra" />
    </main>
  );
}
