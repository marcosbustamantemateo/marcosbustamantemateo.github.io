import { Cylinder, Droplets, MapPin, Sprout, type LucideIcon } from "lucide-react";
import type { Lang } from "./config";
import { content } from "./content";
import type { Copy } from "./copy";

/** Contornos de Natural Earth (dominio público), simplificados. */
const SPAIN = "M678 302L694 303L695 308L679 332L675 334L660 329L658 320L652 317L645 323L638 313L660 297L679 289L681 295zM738 298L716 290L715 283L734 285L740 294zM590 360L588 364L578 361L582 353L596 347L599 349L599 352zM421 50L424 56L442 62L438 74L441 76L447 72L454 77L475 83L484 93L499 91L513 101L525 99L548 101L551 90L585 101L590 119L603 114L615 119L618 124L629 120L653 126L654 122L665 117L682 119L687 129L679 131L684 153L671 166L635 187L623 199L568 215L552 231L561 238L546 245L498 320L504 350L525 371L488 400L472 436L477 445L472 449L446 450L430 461L405 501L401 503L387 498L370 505L351 502L336 506L316 503L288 505L272 519L258 519L246 524L236 543L232 542L231 547L222 550L201 539L191 524L189 513L183 510L181 504L192 492L186 493L182 498L177 490L157 474L158 468L152 474L130 475L125 448L128 439L141 421L150 418L153 409L145 409L133 391L136 374L148 361L151 351L142 346L133 323L123 310L145 309L152 301L156 286L149 276L161 264L159 234L155 218L188 187L191 180L187 174L175 172L171 153L143 151L140 157L130 161L103 158L91 163L87 157L92 147L85 140L55 155L53 142L63 130L56 130L61 121L57 116L57 104L45 108L51 93L45 92L35 81L38 67L53 55L71 55L86 48L85 38L114 24L125 26L137 36L148 39L199 36L211 33L280 49L327 42L357 52L365 46L393 56L411 54z";
const PORTUGAL = "M58 154L68 146L85 140L92 147L87 157L91 163L103 158L130 161L140 157L143 151L171 153L175 172L187 174L191 180L188 187L155 218L159 234L161 264L149 276L156 286L152 301L145 309L123 310L133 323L142 346L151 351L148 361L136 374L133 391L145 409L153 409L150 418L141 421L128 439L125 448L130 475L107 486L68 479L47 485L56 459L58 439L53 424L57 401L53 392L64 393L57 387L36 391L34 378L46 372L50 355L58 349L49 354L40 372L28 375L22 373L22 368L27 332L39 318L55 279L53 270L63 236L64 213L57 174L59 171L55 170L53 166z";

const ICONS: Record<string, LucideIcon> = { oil: Droplets, plastic: Cylinder, field: Sprout };
/** Cada planta en el mapa: a quién pertenece, dónde está y hacia qué lado va su nombre. */
const PINS: { client: string; name: string; x: number; y: number; left?: boolean; below?: boolean }[] = [
  { client: "tupersa", name: "Zaragoza", x: 473, y: 177 },
  { client: "de-prado", name: "Évora", x: 103, y: 383, left: true },
  { client: "de-prado", name: "Beja", x: 106, y: 420, left: true },
  { client: "plasgen", name: "Écija", x: 251, y: 451, left: true },
  { client: "los-gallombares", name: "Láchar", x: 316, y: 474 },
  // Está al lado de Láchar: cuelga hacia el mar para no taparlo.
  { client: "santa-ana-de-salar", name: "Salar", x: 303, y: 478, below: true },
];

/** Las plantas que usan este software. Los marcadores caen en el mapa al bajar la página y se levantan al subir. */
export function Plants({ lang, t }: { lang: Lang; t: Copy }) {
  const icon = (client: string) => ICONS[content.clients.find((c) => c.id === client)!.icon];
  return (
    <section className="zone zone-ink plants" aria-labelledby="plants-title">
      <div className="wrap">
        <div className="plants-text">
          <h2 id="plants-title" data-r="left">{t.plants.title}</h2>
          <p className="plants-with" data-r="left">{t.plants.with} <img src="/images/clients/ansotec.webp" alt="Ansotec" width="440" height="95" loading="lazy" decoding="async" /></p>
          <ul className="clients">
            {content.clients.map((c, i) => {
              const Icon = ICONS[c.icon];
              return (
                <li key={c.id} data-client={c.id} className={`is-${c.icon}`} data-r={i % 2 ? "up" : "left"}>
                  <span className="client-icon"><Icon /></span>
                  <h3>{c.logo ? <img src={`/images/clients/${c.id}.webp`} alt={c.name} width={c.logo[0]} height={c.logo[1]} loading="lazy" decoding="async" /> : c.name}</h3>
                  <p><MapPin />{c.place[lang]}</p>
                </li>
              );
            })}
          </ul>
        </div>
        <svg className="map" viewBox="-60 -4 830 570" role="img" aria-label={t.plants.map} data-scrub="enter">
          <path className="map-side" d={SPAIN + PORTUGAL} />
          <path className="map-land" d={SPAIN} /><path className="map-land" d={PORTUGAL} />
          {PINS.map((p) => {
            const Icon = icon(p.client), kind = content.clients.find((c) => c.id === p.client)!.icon;
            return (
              <g key={p.name} className={`pin is-${kind}`} data-pin={p.client} transform={`translate(${p.x} ${p.y})`}>
                <ellipse className="pin-shade" rx="9" ry="4" />
                <g className="pin-drop">
                  <path d={p.below ? "M0 0C-7 14-19 21-19 37a19 19 0 0 0 38 0C19 21 7 14 0 0z" : "M0 0C-7-14-19-21-19-37a19 19 0 0 1 38 0C19-21 7-14 0 0z"} /><Icon x={-11} y={p.below ? 26 : -48} width={22} height={22} />
                  <text x={p.left ? -27 : 27} y={p.below ? 45 : -29} textAnchor={p.left ? "end" : "start"}>{p.name}</text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
