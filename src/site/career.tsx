import { Briefcase, Building2, Factory, GraduationCap, Laptop } from "lucide-react";
import type { ReactNode } from "react";
import type { Lang } from "./config";
import { content, type Employer } from "./content";
import type { Copy } from "./copy";
import { BrandIcon } from "./icons";
import { currentMonth, parsePeriod, type Period } from "./period";

/** Logotipo o dibujo de cada sitio, por el comienzo de su nombre. */
const LOGOS: [string, ReactNode][] = [
  ["Siemens", <BrandIcon key="s" id="siemens" />],
  ["Ansotec", <Factory key="a" />],
  ["Upwork", <BrandIcon key="u" id="upwork" />],
  ["Fujitsu", <BrandIcon key="f" id="fujitsu" />],
  ["Workana", <Laptop key="w" />],
  ["Grupo Oesía", <Building2 key="o" />],
];

export interface Row {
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

/** Una fila por empresa o centro y la escala de años, para el tablero de la web y para el CV. */
export function careerPlan(employers: Employer[], lang: Lang, t: Copy) {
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
  /** Dónde acaba la barra de cada puesto: los datos se solapan un mes, así que cede el sitio al siguiente. */
  const barEnd = (row: Row, i: number) => {
    const { dates } = row.steps[i];
    return (row.kind === "study" ? undefined : row.steps[i + 1]?.dates.start)
      ?? (dates.end === null ? now + 1 : Math.max(dates.end, dates.start + 1));
  };
  return { rows, years, axisStart, x, barEnd };
}
