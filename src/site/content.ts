/**
 * Contenido público del portfolio. Se lee en el build, nunca en el navegador:
 * la página llega completa y ningún servicio puede retrasarla ni dejarla vacía.
 */
import about from "@/data/aboutMe.json";
import work from "@/data/workExperience.json";
import education from "@/data/education.json";
import languages from "@/data/languages.json";
import testimonials from "@/data/testimonials.json";
import technologies from "@/data/technologyCategories.json";
import clients from "@/data/clients.json";
import projects from "@/data/projects.json";
import siteConfig from "@/data/siteConfig.json";
import { parsePeriod, type Period } from "./period";

type Text = { es: string; en: string };
interface Item { id: string; order: number }
interface Work extends Item { company: string; formerly?: string; position: Text; period: Text; description: Text; technologies: string[] }
interface Education extends Item { institution: string; degree: Text; period: Text; description: Text; technologies: string[] }
interface Testimonial extends Item { name: string; initials: string; content: Text; linkedin?: string; imageUrl?: string }
interface Technology extends Item { label: Text; technologies: string[] }
interface Client extends Item { name: string; logo?: [width: number, height: number]; icon: string; place: Text }
interface Project extends Item { art: string; title: Text; description: Text; tags: { icon: string; text: Text }[] }

/** El tipo se declara aquí porque el JSON puede tener campos de más o de menos. */
const byOrder = <T extends Item>(items: unknown): T[] =>
  [...(items as T[])].sort((a, b) => a.order - b.order);

export const content = {
  about,
  heroStats: siteConfig.heroStats,
  work: byOrder<Work>(work),
  education: byOrder<Education>(education),
  languages: byOrder<Item & { name: string }>(languages),
  testimonials: byOrder<Testimonial>(testimonials),
  technologies: byOrder<Technology>(technologies),
  clients: byOrder<Client>(clients),
  projects: byOrder<Project>(projects),
};

export type WorkEntry = Work & { dates: Period };

export interface Employer {
  id: string;
  company: string;
  /** Nombre que tenía antes la empresa. */
  formerly?: string;
  /** Del puesto más reciente al más antiguo. */
  roles: WorkEntry[];
  dates: Period;
}

/** Agrupa puestos consecutivos en la misma empresa, para que se vean los ascensos. */
export function groupByEmployer(entries: Work[]): Employer[] {
  const employers: Employer[] = [];
  for (const entry of entries) {
    const role = { ...entry, dates: parsePeriod(entry.period.es) };
    const last = employers[employers.length - 1];
    if (last?.company === entry.company) {
      last.roles.push(role);
      last.dates = { start: role.dates.start, end: last.dates.end };
    } else {
      employers.push({
        id: `empresa-${entry.id}`,
        company: entry.company,
        formerly: entry.formerly,
        roles: [role],
        dates: role.dates,
      });
    }
  }
  return employers;
}
