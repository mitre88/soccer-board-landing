import { AppStoreBadge } from "@/components/AppStoreBadge";
import { StoreLink } from "@/components/StoreLink";
import { listing } from "@/lib/appStore";
import type { Club } from "@/lib/academy";

export function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={diagonal ? { transform: "rotate(-45deg)" } : undefined}
    >
      <path d="M4 12h16m-7-7 7 7-7 7" />
    </svg>
  );
}

function Brand() {
  return (
    <a href="/" className="brand-sb" aria-label="SoccerBoard, inicio">
      <svg aria-hidden="true" width="38" height="38" viewBox="0 0 38 38" fill="none">
        <rect width="38" height="38" rx="11" fill="#006c4b" />
        <g stroke="white" strokeWidth="1.7" strokeLinejoin="round">
          <rect x="7.5" y="9.5" width="23" height="19" rx="2" />
          <path d="M19 10v18" />
          <circle cx="19" cy="19" r="4.2" />
          <path d="M8 16h3v6H8m22-6h-3v6h3" />
        </g>
      </svg>
      SoccerBoard
    </a>
  );
}

export function Header() {
  return (
    <header className="mast">
      <div className="wrap">
        <Brand />
        <nav aria-label="Navegación principal">
          <a href="/pizarra">Pizarra</a>
          <a href="/#formaciones">Formaciones</a>
          <a href="/#grandes">
            <span className="long-sb">Así juegan los grandes</span>
            <span className="short-sb">Grandes</span>
          </a>
          <a href="/#entrenar">
            <span className="long-sb">Entrenamiento</span>
            <span className="short-sb">Entrena</span>
          </a>
        </nav>
        <div className="locale">
          <a href="/en" lang="en" aria-label="English">
            EN
          </a>
          <a href="#app" className="pill">
            App para iOS <Arrow diagonal />
          </a>
        </div>
      </div>
    </header>
  );
}

export function Download({ place }: { place: string }) {
  return (
    <>
      <section className="download-sb wrap" id="app" aria-labelledby="get-app-title">
        <div>
          <p className="mini">SoccerBoard Tactics AI</p>
          <h2 id="get-app-title">Del navegador al campo.</h2>
          <p>
            Guarda tus equipos y esquemas en iPhone o iPad. El entrenador con IA de la app funciona sin conexión y te sugiere
            ajustes para tu alineación.
          </p>
          <div className="get-sb">
            <AppStoreBadge place={place} height={48} />
            <StoreLink place={place + "-text"}>
              Descargar en la App Store <Arrow diagonal />
            </StoreLink>
          </div>
          <small>Compra única · iOS {listing.minimumOS} o posterior · Fútbol 11, fútbol 7 y futsal</small>
        </div>
        <figure>
          <img
            src="/app/qr.svg"
            width="180"
            height="180"
            alt="Código QR para descargar SoccerBoard Tactics AI desde la App Store"
          />
          <figcaption>Escanea con tu iPhone</figcaption>
        </figure>
      </section>
      <footer className="wrap foot-sb">
        <Brand />
        <div>
          <a href="/support">Soporte</a>
          <a href="/privacy-policy">Privacidad</a>
          <a href="/terms-of-service">Términos</a>
          <a href="/en" lang="en">
            English
          </a>
        </div>
      </footer>
    </>
  );
}

// Original shirt pictograms use kit colours, without crests or sponsor marks.
export function Shirt({ club }: { club: Club }) {
  const [base, trim] = club.colors;
  return (
    <svg viewBox="0 0 84 84" width="80" height="80" fill="none" aria-hidden="true">
      <path
        d="M31 12 17 17 3 35l13 10 7-7v34h38V38l7 7 13-10-14-18-14-5Q42 24 31 12Z"
        fill={base}
        stroke="#14261f"
        strokeOpacity=".15"
        strokeLinejoin="round"
      />
      {["barcelona", "inter"].includes(club.slug) && <path d="M29 15v57m13-52v52m13-57v57" stroke={trim} strokeWidth="7" />}
      {club.slug === "paris" && <path d="M42 20v52" stroke={trim} strokeWidth="9" />}
      {club.slug === "fluminense" && <path d="M32 16v56m20-56v56" stroke={trim} strokeWidth="10" />}
      <path d="M30 13Q42 27 54 13M5 33l13 10m48 0 13-10" stroke={trim} strokeWidth="4" />
      <path d="M24 68H60M23 38l-1-10m39 10 1-10" stroke="#122619" strokeOpacity=".16" strokeWidth="2" />
    </svg>
  );
}
