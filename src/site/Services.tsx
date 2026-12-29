import { Play } from "lucide-react";
import type { ReactNode } from "react";
import type { Copy } from "./copy";

/** Un dibujo por servicio. Se mueven con CSS cuando el dato pasa por ellos (.is-live). */
const DRAWINGS: ReactNode[] = [
  <svg key="web" viewBox="0 0 160 120">
    <rect className="d-paper" x="10" y="12" width="140" height="96" rx="8" />
    <path className="d-line" d="M10 34h140" /><circle className="d-red" cx="23" cy="23" r="4" /><circle className="d-yellow" cx="36" cy="23" r="4" /><circle className="d-green" cx="49" cy="23" r="4" />
    <rect className="d-blue d-grow" x="24" y="66" width="16" height="30" /><rect className="d-red d-grow" x="46" y="54" width="16" height="42" /><rect className="d-green d-grow" x="68" y="46" width="16" height="50" />
    <rect className="d-yellow d-press" x="98" y="70" width="42" height="22" rx="6" />
    <path className="d-ink d-press" d="M122 80l16 7-7 3-3 7z" /><path className="d-line" d="M98 46h40M98 56h26" />
  </svg>,
  <svg key="api" viewBox="0 0 160 120">
    {[14, 46, 78].map((y, i) => (
      <g key={y}><rect className="d-paper" x="30" y={y} width="100" height="26" rx="5" /><circle className="d-green d-blink" cx="44" cy={y + 13} r="4.5" /><circle className={`${i === 1 ? "d-red" : "d-yellow"} d-blink`} cx="58" cy={y + 13} r="4.5" /><path className="d-line" d={`M80 ${y + 13}h38`} /></g>
    ))}
    <path className="d-line d-flow" d="M4 27h22M4 91h22M134 59h22" />
  </svg>,
  <svg key="mes" viewBox="0 0 160 120">
    <path className="d-paper" d="M12 104V58l28 18V58l28 18V58l28 18V26h22v78z" />
    <rect className="d-blue" x="24" y="84" width="14" height="12" /><rect className="d-yellow" x="50" y="84" width="14" height="12" /><rect className="d-green" x="76" y="84" width="14" height="12" />
    <circle className="d-smoke" cx="107" cy="16" r="6" /><circle className="d-smoke" cx="116" cy="8" r="8" />
    <g className="d-gear"><circle className="d-red" cx="132" cy="82" r="17" /><path className="d-line" d="M132 59v46M109 82h46M116 66l32 32M148 66l-32 32" /><circle className="d-paper" cx="132" cy="82" r="7" /></g>
  </svg>,
  <svg key="azure" viewBox="0 0 160 120">
    <path className="d-paper" d="M44 62a24 24 0 0 1 2-47 32 32 0 0 1 60 6 21 21 0 0 1 8 41z" />
    <g className="d-lift"><rect className="d-red" x="34" y="78" width="28" height="22" /><path className="d-line" d="M41 78v22M48 78v22M55 78v22" /></g>
    <g className="d-lift"><rect className="d-yellow" x="66" y="78" width="28" height="22" /><path className="d-line" d="M73 78v22M80 78v22M87 78v22" /></g>
    <g className="d-lift"><rect className="d-green" x="98" y="78" width="28" height="22" /><path className="d-line" d="M105 78v22M112 78v22M119 78v22" /></g>
    <path className="d-line" d="M20 108h120" />
  </svg>,
];

export function Services({ t }: { t: Copy }) {
  return (
    <section id="services" className="zone zone-blue" aria-labelledby="services-title">
      <div className="wrap">
        <div className="flow-head">
          <h2 id="services-title" data-r="left">{t.servicesTitle}</h2>
          <div data-r="right">
            <p>{t.servicesIntro}</p>
            <button type="button" className="button button-yellow if-motion" id="flow-run" data-again={t.servicesRunAgain}><Play /><span>{t.servicesRun}</span></button>
          </div>
        </div>
        <div className="flow" data-scrub="flow">
          <svg className="flow-line" aria-hidden="true"><path className="flow-rail" /><path className="flow-done" pathLength="1" /></svg>
          <span className="flow-packet" aria-hidden="true" />
          <ol>
            {t.services.map((s, i) => (
              <li key={s.title}>
                <div className="flow-art" aria-hidden="true">{DRAWINGS[i]}</div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
