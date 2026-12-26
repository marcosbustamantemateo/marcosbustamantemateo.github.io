import type { Copy } from "./copy";
import type { Lang } from "./config";
import type { Employer } from "./content";
import { currentMonth, formatPeriod } from "./period";

const HEIGHT = 28;

interface Props {
  employers: Employer[];
  lang: Lang;
  t: Copy;
}

/**
 * La carrera como el tablero de planificación de un MES: una línea por empresa
 * sobre un eje de años. Dentro de una empresa, cada ascenso sube un escalón.
 */
export function CareerBoard({ employers, lang, t }: Props) {
  const now = currentMonth();
  const firstYear = Math.floor(Math.min(...employers.map((e) => e.dates.start)) / 12);
  const lastYear = Math.floor(now / 12);
  const axisStart = firstYear * 12;
  const span = (lastYear + 1) * 12 - axisStart;
  const x = (month: number) => `${(((month - axisStart) / span) * 100).toFixed(2)}%`;
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i);

  const grid = years.map((year) => (
    <line key={year} className="board-grid" x1={x(year * 12)} x2={x(year * 12)} y1="0" y2="100%" />
  ));

  return (
    <section className="board" aria-labelledby="board-title">
      <h2 id="board-title" className="visually-hidden">{t.boardTitle}</h2>
      <svg className="board-axis" width="100%" height="24" aria-hidden="true">
        {years.map((year, i) => (
          <text key={year} x={x(year * 12)} y="16" className={i % 2 ? "board-year board-year-odd" : "board-year"}>
            {year}
          </text>
        ))}
      </svg>
      <ul>
        {employers.map((employer) => {
          const active = employer.dates.end === null;
          const steps = [...employer.roles].reverse();
          return (
            <li key={employer.id}>
              <a className="board-row" href={`#${employer.id}`}>
                <span className="board-label">
                  <strong>{employer.company}</strong>
                  <span>{formatPeriod(employer.dates, lang)}</span>
                </span>
                <svg className="board-track" width="100%" height={HEIGHT} aria-hidden="true">
                  {grid}
                  {steps.map((role, i) => {
                    // Los puestos se solapan un mes en los datos: cada uno acaba donde empieza el siguiente.
                    const end = steps[i + 1]?.dates.start ?? role.dates.end ?? now + 1;
                    const height = (HEIGHT * (i + 1)) / steps.length;
                    return (
                      <rect
                        key={role.id}
                        className={active ? "board-bar is-active" : "board-bar"}
                        x={x(role.dates.start)}
                        width={x(axisStart + end - role.dates.start)}
                        y={HEIGHT - height}
                        height={height}
                      />
                    );
                  })}
                </svg>
              </a>
            </li>
          );
        })}
      </ul>
      <p className="board-hint">{t.boardHint}</p>
    </section>
  );
}
