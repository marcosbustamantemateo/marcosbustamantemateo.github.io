import { DraftingCompass, Droplets, Factory, Globe, Languages, Leaf, Lock, PackagePlus, Send, Tag, TrendingUp, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { Lang } from "./config";
import { content } from "./content";
import type { Copy } from "./copy";
import { TechIcon, isWordmark } from "./icons";
import { Extrusion } from "./Extrusion";
import { Mill } from "./Mill";
import { Plants } from "./Plants";

const TAG_ICONS: Record<string, LucideIcon> = { factory: Factory, blueprint: DraftingCompass, drop: Droplets, globe: Globe, languages: Languages, leaf: Leaf, lock: Lock, tag: Tag, trend: TrendingUp };

const BRAND_TAGS: Record<string, string> = { siemens: "Siemens", zebra: "Zebra", powerbi: "Microsoft Power BI" };

/** Dibujos propios: del trabajo para clientes no se enseña ninguna pantalla real. */
const ART: Record<string, ReactNode> = {
  mill: (
    <svg viewBox="0 0 320 180">
      <path className="d-line" d="M0 160h320" />
      <path className="d-yellow" d="M14 52h76l-20 40H34z" /><g className="a-drip">{[30, 44, 58, 72].map((x, i) => <circle key={x} className="d-green" cx={x} cy={i % 2 ? 42 : 36} r="7" />)}</g>
      <path className="d-ink" d="M44 92h16v18H44zM30 142h10v18H30zM196 128h40v10h-40z" />
      <rect className="d-red" x="24" y="110" width="58" height="32" rx="5" /><path className="d-ink" d="M82 120h16v12H82z" />
      <rect className="d-blue" x="98" y="104" width="98" height="44" rx="8" /><circle className="d-paper" cx="124" cy="126" r="12" /><circle className="d-paper" cx="170" cy="126" r="12" />
      <path className="d-line" d="M124 114v24M112 126h24M170 114v24M158 126h24" />
      <path className="d-paper" d="M236 48q34-22 68 0v112h-68z" /><path className="d-yellow a-fill" d="M250 74h40v72h-40z" /><path className="d-line" d="M250 74h40v72h-40z" />
      <path className="d-yellow a-node" d="M216 62c10 14 14 20 14 27a14 14 0 0 1-28 0c0-7 4-13 14-27z" />
    </svg>
  ),
  kiosk: (
    <svg viewBox="0 0 320 180">
      <path className="d-line" d="M0 160h320" />
      <path className="d-ink" d="M56 118h36v42H56z" /><rect className="d-blue" x="20" y="18" width="108" height="100" rx="10" /><rect className="d-paper" x="32" y="30" width="84" height="58" rx="4" />
      <path className="d-green a-node" d="M52 44c0-7 8-10 18-10 0 9-6 14-18 10z" /><path className="d-line" d="M78 42h28M44 60h62M44 72h40" /><rect className="d-red" x="44" y="98" width="60" height="9" rx="3" />
      <g className="a-label"><path className="d-paper" d="M50 104h48v40l-8-5-8 5-8-5-8 5-8-5-8 5z" /><path className="d-line" d="M58 114h32M58 124h22" /></g>
      <path className="d-green" d="M144 160v-22a21 21 0 0 1 42 0v22z" /><circle className="d-peach" cx="165" cy="102" r="15" /><path className="d-yellow" d="M142 98c6-3 8-4 9-8a15 15 0 0 1 28 0c1 4 3 5 9 8z" />
      <g><path className="d-yellow" d="M204 90h72v44h-72z" /><path className="d-green" d="M208 90c4-16 16-16 20-8 6-12 20-10 22 0 8-8 20-4 22 8z" /><path className="d-red" d="M280 98h18l12 18v18h-30z" /><circle className="d-ink" cx="224" cy="146" r="14" /><circle className="d-ink" cx="290" cy="146" r="14" /></g>
    </svg>
  ),
  extrusion: (
    <svg viewBox="0 0 320 180">
      <path className="d-line" d="M0 160h320" />
      <path className="d-yellow" d="M22 24h64L66 62H42z" /><g className="a-drip">{[34, 48, 62, 74].map((x, i) => <circle key={x} className="d-red" cx={x} cy={i % 2 ? 16 : 11} r="5" />)}</g>
      <path className="d-ink" d="M36 98h12v62H36zM126 98h12v62h-12z" />
      <rect className="d-blue" x="20" y="62" width="132" height="38" rx="5" />
      {[46, 74, 102].map((x) => <rect key={x} className="d-red a-heat" x={x} y="58" width="14" height="46" rx="3" />)}
      <path className="d-paper" d="M152 68h22v26h-22z" />
      <path className="d-line a-film" d="M174 81C196 81 196 40 214 40S238 58 262 70" />
      <circle className="d-green" cx="214" cy="48" r="9" />
      <path className="d-ink" d="M256 106h12l10 54h-32z" />
      <g className="a-reel"><circle className="d-paper" cx="262" cy="106" r="40" /><circle className="d-yellow" cx="262" cy="106" r="27" /><path className="d-line" d="M262 80v52M236 106h52" /><circle className="d-ink" cx="262" cy="106" r="8" /></g>
    </svg>
  ),
  labels: (
    <svg viewBox="0 0 320 180">
      <path className="d-line" d="M0 160h320" />
      <path className="d-ink" d="M20 58l14-22h84l14 22v102H20z" /><rect className="d-blue" x="32" y="66" width="60" height="30" rx="4" /><circle className="d-green a-node" cx="112" cy="81" r="7" />
      <g className="a-label"><rect className="d-paper" x="36" y="112" width="104" height="38" /><path className="d-ink" d="M44 119h6v24h-6zM54 119h3v24h-3zM61 119h8v24h-8zM73 119h3v24h-3zM80 119h6v24h-6z" /><path className="d-line" d="M98 124h32M98 137h22" /></g>
      <path className="d-ink" d="M20 104h112v12H20z" />
      <g><path className="d-green" d="M166 160V92l7-16 7 16v68zM184 160V84l7-16 7 16v76zM202 160V92l7-16 7 16v68z" /><rect className="d-paper" x="160" y="112" width="62" height="26" rx="3" /><path className="d-line" d="M170 118v14M178 118v14M184 118v14M194 118v14M200 118v14M211 118v14" /></g>
      <path className="d-red a-beam" d="M262 66L222 112v26z" />
      <path className="d-yellow" d="M260 42h40a8 8 0 0 1 8 8v18a8 8 0 0 1-8 8l-6 44h-22l4-44h-16z" /><path className="d-ink" d="M250 46h14v26h-14z" />
    </svg>
  ),
  board: (
    <svg viewBox="0 0 320 180">
      <path className="d-line" d="M8 164h304" />
      <rect className="d-paper" x="104" y="14" width="198" height="108" rx="8" /><path className="d-ink" d="M192 122h22v42h-22z" />
      <rect className="d-blue a-grow" x="120" y="74" width="16" height="36" /><rect className="d-red a-grow" x="142" y="56" width="16" height="54" /><rect className="d-green a-grow" x="164" y="40" width="16" height="70" />
      <circle className="d-yellow" cx="222" cy="56" r="24" /><path className="d-red" d="M222 56V32a24 24 0 0 1 23 31z" />
      <path className="d-line" d="M262 40h28M262 54h20M196 98h94" /><path className="d-line a-link" d="M196 108h94" />
      <g className="a-node"><path className="d-blue" d="M22 164v-26a22 22 0 0 1 44 0v26z" /><circle className="d-peach" cx="44" cy="98" r="16" /><path className="d-yellow" d="M24 96a20 20 0 0 1 40 0z" /></g>
      <g className="a-node"><path className="d-ink" d="M246 164v-18a20 20 0 0 1 40 0v18z" /><circle className="d-peach" cx="266" cy="116" r="14" /><path className="d-red" d="M263 132h6l3 18-6 6-6-6z" /></g>
    </svg>
  ),
  forecast: (
    <svg viewBox="0 0 320 180">
      <circle className="d-blue" cx="84" cy="92" r="60" />
      <path className="d-line" d="M24 92h120M84 32v120M84 32c-40 34-40 86 0 120M84 32c40 34 40 86 0 120M34 60h100M34 124h100" />
      <path className="d-line a-link" d="M52 74L98 56L122 98L74 122z" />
      {[[52, 74, "d-yellow"], [98, 56, "d-red"], [122, 98, "d-green"], [74, 122, "d-yellow"]].map(([x, y, c]) => <circle key={x} className={`${c} a-node`} cx={x} cy={y} r="9" />)}
      <path className="d-line" d="M172 156h136" />
      <rect className="d-ink" x="180" y="112" width="20" height="44" /><rect className="d-ink" x="206" y="98" width="20" height="58" />
      <rect className="d-yellow a-grow" x="232" y="82" width="20" height="74" /><rect className="d-red a-grow" x="258" y="62" width="20" height="94" /><rect className="d-green a-grow" x="284" y="40" width="20" height="116" />
      <path className="d-line a-link" d="M190 98l26-16 26-20 26-22 24-20" /><path className="d-ink" d="M286 12l16-2-4 16z" />
    </svg>
  ),
  packaging: (
    <svg viewBox="0 0 320 180">
      <path className="d-line" d="M8 160h304" />
      <g className="a-pack"><path className="d-yellow" d="M26 76l52-22 52 22v66l-52 20-52-20z" /><path className="d-paper" d="M26 76l52-22 52 22-52 20z" /><path className="d-line" d="M78 96v66" />
        <path className="d-green" d="M90 128c0-20 14-28 34-28 0 22-12 32-34 28z" /><path className="d-line" d="M88 136c8-14 16-20 26-26" /></g>
      {[["A", 122, "d-green"], ["B", 100, "d-lime"], ["C", 80, "d-yellow"], ["D", 60, "d-orange"], ["E", 42, "d-red"]].map(([letter, w, c], i) => (
        <g key={letter} className={i ? undefined : "a-best"}>
          <path className={String(c)} d={`M172 ${18 + i * 28}h${Number(w) - 10}l12 11-12 11H172z`} /><text x="184" y={36 + i * 28}>{letter}</text>
        </g>
      ))}
    </svg>
  ),
  sealed: (
    <svg viewBox="0 0 320 180">
      <path className="d-line" d="M20 160h280" />
      <rect className="d-orange" x="70" y="44" width="180" height="116" rx="4" />
      <path className="d-line" d="M70 82h180M70 122h180" /><path className="d-ink" d="M84 44h18v116H84zM218 44h18v116h-18z" />
      <g className="a-lock"><path className="d-line a-shackle" d="M138 92V74a22 22 0 0 1 44 0v18" /><rect className="d-yellow" x="126" y="90" width="68" height="52" rx="8" /><circle className="d-ink" cx="160" cy="112" r="7" /><path className="d-line" d="M160 114v14" /></g>
    </svg>
  ),
};

/** Primero las maquetas, que se manejan. Después, los trabajos sobre una cinta que avanza al bajar la página y retrocede al subir. */
export function Projects({ lang, t }: { lang: Lang; t: Copy }) {
  return (
    <div id="projects">
      <section className="zone zone-light belt" aria-labelledby="projects-title" data-belt>
        <div className="belt-view">
          <h2 id="projects-title" className="wrap" data-r="left">{t.projectsTitle}</h2>
          <ul className="belt-items">
            {content.projects.map((project) => (
              <li key={project.id} className="crate">
                <div className="crate-screen">
                  <span className="crate-bar" aria-hidden="true"><i /><i /><i /></span>
                  <div className="crate-art" aria-hidden="true">{ART[project.art]}</div>
                </div>
                <div className="crate-body">
                  <h3>{project.title[lang]}</h3>
                  <p>{project.description[lang]}</p>
                  <ul className="tech">
                    {project.tags.map(({ icon, text }) => {
                      const Icon = TAG_ICONS[icon], brand = BRAND_TAGS[icon];
                      return <li key={icon}>{Icon ? <Icon className="icon" /> : <TechIcon name={brand} />}<span className={brand && isWordmark(brand) ? "visually-hidden" : undefined}>{text[lang]}</span></li>;
                    })}
                  </ul>
                </div>
              </li>
            ))}
            <li className="crate crate-yours">
              <PackagePlus aria-hidden="true" />
              <h3>{t.yours.title}</h3>
              <a className="button" href="#contact"><Send />{t.yours.action}</a>
            </li>
          </ul>
          <div className="belt-rollers" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} />)}</div>
        </div>
      </section>
      <Plants lang={lang} t={t} />
      <Mill t={t} />
      <Extrusion t={t} />
    </div>
  );
}
