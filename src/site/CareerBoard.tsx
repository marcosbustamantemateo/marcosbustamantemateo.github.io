import { Briefcase, ChevronDown, CodeXml, Flag, GraduationCap, Star, type LucideIcon } from "lucide-react";
import type { Copy } from "./copy";
import type { Lang } from "./config";
import { careerPlan } from "./career";
import type { Employer } from "./content";
import { TechList } from "./icons";
import { formatPeriod } from "./period";

const HEIGHT = 40;

/**
 * La carrera como el tablero de planificación de un MES: una línea por empresa sobre un eje de años.
 * Al bajar la página pasa el tiempo; al subir, retrocede (src/client/career.ts). Cada fila se abre.
 */
export function CareerBoard({ employers, lang, t }: { employers: Employer[]; lang: Lang; t: Copy }) {
  const { rows, years, axisStart, x, barEnd } = careerPlan(employers, lang, t);
  const firstYear = years[0], lastYear = years[years.length - 1];
  const grid = years.map((year) => <line key={year} className="board-grid" x1={x(year * 12)} x2={x(year * 12)} y1="0" y2="100%" />);

  return (
    <section id="experience" className="career wrap" aria-labelledby="experience-title" data-first={firstYear} data-years={years.length}>
      <div className="career-head">
        <h2 id="experience-title" data-r="left">{t.experienceTitle}</h2>
        <ul className="legend" data-r="right">
          <li className="is-now"><Star />{t.legend.now}</li>
          <li className="is-work"><Briefcase />{t.legend.work}</li>
          <li className="is-study"><GraduationCap />{t.legend.study}</li>
        </ul>
      </div>
      <div className="board">
        <div className="board-axis" aria-hidden="true">
          <svg width="100%" height="28">
            {years.map((year, i) => (
              <text key={year} x={x(year * 12 + 6)} y="19" textAnchor="middle" className={i % 2 ? "is-odd" : undefined}>{year}</text>
            ))}
          </svg>
        </div>
        <ol>
          {rows.map((row, r) => (
            <li key={row.id} id={row.id} className={`row is-${row.kind}`} data-r={r % 2 ? "right" : "left"}>
              <h3>
                <button type="button" aria-expanded={false} aria-controls={`${row.id}-detail`}>
                  <span className="row-logo">{row.logo}</span>
                  <span className="row-name">{row.name}<small>{formatPeriod(row.dates, lang)}</small></span>
                  <span className="row-track" aria-hidden="true">
                    <svg width="100%" height={HEIGHT}>{r ? <use href="#board-grid" /> : <g id="board-grid">{grid}</g>}</svg>
                    <svg className="row-bars" width="100%" height={HEIGHT}>
                      {row.steps.map((step, i) => {
                        const height = row.kind === "study" ? 100 : (100 * (i + 1)) / row.steps.length;
                        return <rect key={step.id} x={x(step.dates.start)} width={x(axisStart + barEnd(row, i) - step.dates.start)} y={`${100 - height}%`} height={`${height}%`} />;
                      })}
                    </svg>
                  </span>
                  <ChevronDown className="row-chevron" />
                </button>
              </h3>
              <div className="row-detail" id={`${row.id}-detail`}>
                <div>
                  <ol className="stairs">
                    {row.steps.map((step, i) => {
                      const Step: LucideIcon = row.kind === "study" ? GraduationCap : i === 0 ? CodeXml : i === row.steps.length - 1 ? Flag : Star;
                      return (
                        <li key={step.id}>
                          <span className="stair-icon"><Step /></span>
                          <h4>{step.title}</h4>
                          <p className="dates">{formatPeriod(step.dates, lang)}</p>
                          <p>{step.text}</p>
                          {step.tech && <TechList names={step.tech} className="tech tech-chips" />}
                        </li>
                      );
                    })}
                  </ol>
                  {row.kind !== "study" && <TechList names={row.tech} className="tech tech-chips" />}
                </div>
              </div>
            </li>
          ))}
        </ol>
        <div className="playhead" aria-hidden="true"><span>{lastYear}</span></div>
      </div>
    </section>
  );
}
