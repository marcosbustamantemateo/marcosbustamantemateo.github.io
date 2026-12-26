import type { Lang } from "./config";

/** Meses contados desde el año 0, para poder restar y ordenar fechas. */
export interface Period {
  start: number;
  /** null: sigue en curso. */
  end: number | null;
}

const toMonths = (month: string, year: string) => Number(year) * 12 + Number(month) - 1;

/** Lee "10/2023 – Presente ..." o "01/2022 – 02/2023 ...", el formato que guarda el panel. */
export function parsePeriod(text: string): Period {
  const dates = [...text.matchAll(/(\d{2})\/(\d{4})/g)];
  if (dates.length === 0) throw new Error(`Periodo sin fechas: "${text}"`);
  const [first, second] = dates;
  return {
    start: toMonths(first[1], first[2]),
    end: second ? toMonths(second[1], second[2]) : null,
  };
}

const formatMonth = (months: number, lang: Lang) =>
  new Intl.DateTimeFormat(lang, { month: "short", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(Math.floor(months / 12), months % 12, 1)))
    .replace(".", "");

export function formatPeriod({ start, end }: Period, lang: Lang): string {
  if (end === start) return formatMonth(start, lang);
  const last = end === null ? (lang === "es" ? "hoy" : "today") : formatMonth(end, lang);
  return `${formatMonth(start, lang)} – ${last}`;
}

export const currentMonth = (now = new Date()) => now.getUTCFullYear() * 12 + now.getUTCMonth();
