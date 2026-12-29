import { Briefcase, Building2, ChevronDown, CodeXml, Factory, Flag, GraduationCap, Laptop, Star, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { Copy } from "./copy";
import type { Lang } from "./config";
import { content, type Employer } from "./content";
import { BrandIcon, TechList } from "./icons";
import { currentMonth, formatPeriod, parsePeriod, type Period } from "./period";

const HEIGHT = 40;

/** Logotipo o dibujo de cada sitio, por el comienzo de su nombre. */
const LOGOS: [string, ReactNode][] = [
  ["Siemens", <BrandIcon key="s" id="siemens" />],
  ["Ansotec", <Factory key="a" />],
  ["Upwork", <BrandIcon key="u" id="upwork" />],
  ["Fujitsu", <BrandIcon key="f" id="fujitsu" />],
  ["Workana", <Laptop key="w" />],
  ["Grupo Oesía", <Building2 key="o" />],
];

interface Row {
  id: string;
  name: string;
  dates: Period;
  kind: "now" | "work" | "study";
  logo: ReactNode;
  /** Del más antiguo al más reciente: cada uno sube un escalón. */
  steps: { id: string; title: string; dates: Period; text: string; tech?: string[] }[];
  tech: string[];
}

function studies(lang: Lang): Row[] {
  const places = [...new Set(content.education.map((e) => e.institution))];
  return places.map((name) => {
    const courses = content.education
      .filter((e) => e.institution === name)
      .map((e) => ({ id: e.id, title: e.degree[lang], dates: parsePeriod(e.period.es), text: e.description[lang], tech: e.technologies }))
      .sort((a, b) => a.dates.start - b.dates.start);
    const last = courses[courses.length - 1].dates;
    return {
      id: `centro-${courses[0].id}`, name, kind: "study", logo: <GraduationCap />, steps: courses,
      dates: { start: courses[0].dates.start, end: last.end }, tech: courses.flatMap((c) => c.tech),
    };
  });
}

/**
 * La carrera como el tablero de planificación de un MES: una línea por empresa sobre un eje de años.
 * Al bajar la página pasa el tiempo; al subir, retrocede (src/client/career.ts). Cada fila se abre.
 */
export function CareerBoard({ employers, lang, t }: { employers: Employer[]; lang: Lang; t: Copy }) {
  const rows: Row[] = [
    ...employers.map((e): Row => ({
      id: e.id, name: e.formerly ? `${e.company} (${t.formerly} ${e.formerly})` : e.company, dates: e.dates, kind: e.dates.end === null ? "now" : "work",
      logo: LOGOS.find(([start]) => e.company.startsWith(start))?.[1] ?? <Briefcase />,
      steps: [...e.roles].reverse().map((r) => ({ id: r.id, title: r.position[lang], dates: r.dates, text: r.description[lang] })),
      tech: e.roles.flatMap((r) => r.technologies),
    })),
    ...studies(lang),
  ];
  const now = currentMonth();
  const firstYear = Math.floor(Math.min(...rows.map((r) => r.dates.start)) / 12);
  const lastYear = Math.floor(now / 12);
  const axisStart = firstYear * 12;
  const span = (lastYear + 1) * 12 - axisStart;
  const x = (month: number) => `${(((month - axisStart) / span) * 100).toFixed(2)}%`;
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i);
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
                        // Los puestos se solapan un mes en los datos: cada uno acaba donde empieza el siguiente.
                        const next = row.kind === "study" ? undefined : row.steps[i + 1]?.dates.start;
                        const end = next ?? (step.dates.end === null ? now + 1 : Math.max(step.dates.end, step.dates.start + 1));
                        const height = row.kind === "study" ? 100 : (100 * (i + 1)) / row.steps.length;
                        return <rect key={step.id} x={x(step.dates.start)} width={x(axisStart + end - step.dates.start)} y={`${100 - height}%`} height={`${height}%`} />;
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
