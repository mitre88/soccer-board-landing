import type { FormationName } from "./board/formations.ts";

export const lessons: Record<FormationName, [string, string, string, string]> = {
  "4-3-3": [
    "Abrir el campo",
    "Deja al extremo sobre la línea. Cuando arrastre al lateral, el interior puede entrar por el hueco que queda entre lateral y central.",
    "Si los dos interiores llegan al área, el pivote queda solo ante la contra.",
    "Juega por tres carriles. El gol vale doble si un interior recibe a la espalda del medio rival tras un pase a banda.",
  ],
  "4-4-2": [
    "Cerrar el centro",
    "Coloca a los puntas a distinta altura. Uno orienta la salida hacia una banda y el otro tapa el pase de regreso al pivote.",
    "El cambio de orientación castiga al extremo que tarda en volver.",
    "Pon dos puertas por dentro. Durante tres minutos cuenta cuántas veces obligas al rival a salir por fuera sin que pase por ellas.",
  ],
  "3-5-2": [
    "Ganar el medio",
    "Da amplitud con los carrileros. Un punta baja para atraer a un central y el segundo amenaza el espacio que acaba de abrirse.",
    "Si el central exterior sale a banda y el de en medio no bascula, se abre un pasillo hacia el arco.",
    "En media cancha, enfrenta a dos puntas y un interior con tres centrales. Puntúa el desmarque que empieza justo al bajar el compañero.",
  ],
  "4-2-3-1": [
    "Encontrar al diez",
    "Escalona a los dos mediocentros. Si el primero recibe de cara, el segundo puede atraer una marca y abrir la línea de pase al mediapunta.",
    "Dos pivotes en paralelo pueden quedar anulados por un solo delantero.",
    "Marca un rectángulo detrás del mediocampo rival. Da un punto al diez por recibir perfilado y otro si conecta con el nueve en dos toques.",
  ],
  "5-3-2": [
    "Proteger el área",
    "Cuando el balón va a la banda, sale el carrilero más cercano. Su central cubre la diagonal y el carrilero opuesto se cierra al segundo palo.",
    "Una línea demasiado hundida concede disparos y pases atrás en la frontal.",
    "Alterna centros y pases atrás. Pide al medio más cercano que nombre en voz alta a quién va a cubrir antes del envío.",
  ],
  "3-4-3": [
    "Fijar por fuera",
    "Abre a un carrilero y coloca al extremo de ese lado entre líneas. Obliga al lateral rival a elegir a cuál de los dos seguir.",
    "Si saltan los dos carrileros, un robo deja mucho campo para correr por los costados.",
    "Juega un tres contra dos en banda con central, carrilero y extremo. Cambia el lado de salida en cada repetición y alterna quién rompe.",
  ],
};

export const styles = [
  [
    "Juego de posición",
    "¿Puedes ver al compañero que está detrás de tu marcador?",
    "El tercer hombre",
    "En un espacio de 18 × 14 m, juega cuatro contra cuatro con tres apoyos neutrales. Coloca uno dentro y dos en los fondos. Para puntuar hay que ir de un fondo al otro pasando por un compañero que recibe de cara.",
    "Si el receptor solo puede devolver al origen, separa al tercer jugador dos pasos de la línea de pase. Repite y cuenta cuántas veces consigues girar el juego.",
    "through-ball",
  ],
  [
    "Presión alta",
    "¿Qué pase activa la presión del equipo?",
    "Cerrar la salida",
    "En medio campo enfrenta a portero, cuatro defensas y pivote contra cinco presionantes. El punta arranca cuando el central juega atrás. El extremo se acerca en curva para cerrar el pase al lateral y el interior vigila al pivote.",
    "Si el rival sale por el centro, congela la acción y comprueba qué línea de pase dejó abierta el primer jugador. Cambia a los cinco tras cuatro salidas.",
    "4-3-3",
  ],
  [
    "Bloque medio",
    "¿Cuándo conviene dejar que el rival tenga la pelota?",
    "La trampa en la banda",
    "Coloca dos líneas de cuatro frente a seis atacantes y dos apoyos exteriores. Permite la circulación entre centrales. Cuando reciba el lateral, el extremo salta, el medio cubre por dentro y el lateral propio vigila la espalda.",
    "Cuenta pases interiores concedidos, además de recuperaciones. Si un solo pase supera las dos líneas, reduce el espacio entre ellas antes de volver a presionar.",
    "4-4-2",
  ],
  [
    "Transición ofensiva",
    "Tras el robo, ¿hay espacio para correr o hace falta un apoyo?",
    "Mirar antes de arrancar",
    "Divide un campo de 36 × 26 m en tres franjas y juega seis contra seis. Al recuperar, un punta amenaza la espalda y un interior se ofrece cerca. Da doble valor al gol si el primer pase supera una línea.",
    "Si el recuperador está de espaldas, admite el pase de seguridad. Pregunta al apoyo qué vio antes de recibir y repite desde la misma posición.",
    "wing-cross",
  ],
  [
    "Balón parado",
    "¿Quién recoge el despeje si el centro no llega al rematador?",
    "El primer palo como señuelo",
    "Coloca tres rematadores, tres defensores y un portero. Uno de los atacantes arranca al primer palo y otro espera medio segundo para entrar por detrás. Deja al tercero en la frontal para la segunda jugada.",
    "Alterna dos envíos cortos con un centro largo. Cuenta las recepciones limpias y comprueba quién protege la salida rival cuando el balón se pierde.",
    "corner",
  ],
] as const;

export interface Club {
  slug: string;
  name: string;
  colors: [string, string];
  match: string;
  shape: string;
  title: string;
  read: string;
  counter: string;
  drill: string;
  cue: string;
  source: string;
}

export const clubs: Club[] = [
  {
    slug: "real-madrid",
    name: "Real Madrid",
    colors: ["#ffffff", "#5746b5"],
    match: "Dortmund · Final de Champions 2024",
    shape: "4-3-3",
    title: "El ajuste de Valverde",
    read: "En Wembley, el Dortmund encontraba espacio para correr tras recuperar. Ancelotti movió a Rodrygo hacia la derecha y acercó a Valverde a Kroos y Camavinga. El triángulo central dejó a un compañero cerca del balón incluso cuando se perdía. En la pizarra usamos un 4-3-3 para estudiar ese ajuste de la segunda parte.",
    counter:
      "Un rival que acumule jugadores por fuera puede obligar al interior a abandonar el centro. El extremo debe decidir cuándo bajar con el lateral contrario.",
    cue: "Sigue al interior derecho mientras el balón está en la otra banda.",
    drill:
      "Ataca con tres medios y tres delanteros frente a cinco defensores. Si los defensores roban, tienen dos puertas centrales para salir. Para la jugada justo antes del robo y comprueba si un interior puede cerrar cada puerta.",
    source:
      "https://www.uefa.com/uefachampionsleague/news/028e-1b0b8f0dfe11-7221a1d0c10b-1000--in-the-zone-how-madrid-turned-the-tide-on-dortmund/",
  },
  {
    slug: "barcelona",
    name: "FC Barcelona",
    colors: ["#213b8b", "#b51d4a"],
    match: "Bayern · Champions 2024/25",
    shape: "4-2-3-1",
    title: "Intercambiar marcas en carrera",
    read: "En el primer gol contra el Bayern, Lewandowski bajó de espaldas. Fermín y Raphinha intercambiaron sus alturas detrás de él. La duda de los marcadores le dio a Fermín el tiempo necesario para filtrar hacia Raphinha. El 4-2-3-1 sirve aquí para distinguir al mediapunta del atacante que acelera.",
    counter:
      "Una defensa que entregue las marcas entre compañeros puede neutralizar el cruce. Si el central espera atrás, el nueve tiene espacio para girarse.",
    cue: "Observa cuándo arranca el extremo en relación con la descarga del nueve.",
    drill:
      "Sitúa un delantero, un mediapunta y un extremo frente a tres marcadores. Repite la misma salida primero con marcas individuales y después con defensa zonal. Pide al nueve que elija entre devolver y girar.",
    source:
      "https://www.uefa.com/uefachampionsleague/news/0292-1c2b0150736d-ab0846cbfde8-1000--in-the-zone-how-barcelona-overcame-bayerns-marking-in-impressive-triumph/",
  },
  {
    slug: "manchester-city",
    name: "Manchester City",
    colors: ["#79cbef", "#ffffff"],
    match: "Inter · Champions 2022/23",
    shape: "3-2-4-1",
    title: "Un central al lado de Rodri",
    read: "En las eliminatorias, Stones podía abandonar la última línea y formar pareja con Rodri. Con tres defensores detrás y cuatro opciones por delante, el poseedor tenía salidas a distintas alturas. En la final ante el Inter, el medio también tomó forma de rombo. Aquí se ensaya el paso de cuatro defensores a tres.",
    counter:
      "La subida del central abre un costado si el rival recupera y cambia de orientación de inmediato. El defensor exterior debe estar preparado para temporizar.",
    cue: "Mira el espacio que aparece delante de la defensa cuando un central avanza.",
    drill:
      "Arma una salida de cuatro frente a dos puntas. Haz que un central se adelante solo después de que el lateral se cierre. Cuenta cuántas veces el nuevo pivote recibe de frente y compara con una salida fija.",
    source:
      "https://www.uefa.com/uefachampionsleague/news/0282-183fa8a707c0-4056c043e3d1-1000--in-the-zone-city-s-winning-formula/",
  },
  {
    slug: "inter",
    name: "Inter de Milán",
    colors: ["#2861d3", "#11182c"],
    match: "Manchester City · Final de Champions 2023",
    shape: "3-5-2",
    title: "Cuándo debe saltar el central",
    read: "Darmian y Bastoni salían de la línea de tres para encimar a los jugadores que recibían entre líneas. Brozović podía seguir pendiente de Rodri. La clave está en los dos defensores que quedan detrás mientras un compañero avanza.",
    counter:
      "Una descarga a un toque puede habilitar a un corredor a la espalda del central. El carrilero más próximo tiene que cerrarse antes de perseguir al extremo.",
    cue: "Fíjate en quién ocupa el espacio que deja el central exterior.",
    drill:
      "Juega con tres centrales y dos carrileros frente a dos extremos, un punta y un diez. Cada recepción del diez activa una salida. Cambia el perfil del pasador para que la defensa practique ambos lados.",
    source:
      "https://www.uefa.com/uefachampionsleague/news/0282-183fa8a707c0-4056c043e3d1-1000--in-the-zone-city-s-winning-formula/",
  },
  {
    slug: "paris",
    name: "Paris Saint-Germain",
    colors: ["#172c58", "#ed3f58"],
    match: "Inter · Final de Champions 2025",
    shape: "4-3-3",
    title: "El lateral que llega como nueve",
    read: "Dembélé se alejaba de los centrales para ofrecer un apoyo en el medio. El primer gol ilustra la otra mitad de esa libertad. Hakimi, lateral derecho, llegó a zona de remate para recibir el envío de Doué. La rotación funciona porque otro jugador ocupa el espacio que se libera.",
    counter:
      "Si los dos laterales atacan al mismo tiempo, una pérdida deja expuestos los costados. El pivote y el lateral opuesto pueden formar una primera cobertura.",
    cue: "Aparta la mirada del balón y sigue la diagonal del lateral derecho.",
    drill:
      "En un ataque de siete contra seis, permite que el extremo conduzca por dentro. El lateral decide si pasar por fuera o atacar el área. Repite dejando que el defensor elija a quién seguir.",
    source:
      "https://www.uefa.com/uefachampionsleague/news/029a-1de59ec3c409-b73cdfba5169-1000--in-the-zone-how-paris-movement-bewildered-inter/",
  },
  {
    slug: "fluminense",
    name: "Fluminense",
    colors: ["#8c2548", "#05735c"],
    match: "Al Ahly · Mundial de Clubes 2023",
    shape: "4-4-2",
    title: "Juntar para cambiar de lado",
    read: "El 4-4-2 describe al Fluminense sin balón en esta semifinal. Al recuperarlo, André se acercaba a los centrales para conducir la salida. Los apoyos junto a una banda atraían defensores y una diagonal permitía atacar el lado menos poblado.",
    counter:
      "La banda puede convertirse en una trampa si el pivote queda en la misma línea que sus compañeros. Hay que mantener un pase de vuelta y un receptor alejado.",
    cue: "Sigue al jugador más lejano mientras los demás se acercan al balón.",
    drill:
      "Juega cinco contra cinco con dos apoyos exteriores. Reúne tres atacantes en un costado y da un punto si el apoyo opuesto recibe orientado antes de que bascule el bloque rival.",
    source:
      "https://www.fifatrainingcentre.com/en/game/tournaments/fcwc/2023/fluminense-use-possession-game-to-book-club-world-cup-final-berth.php",
  },
];
