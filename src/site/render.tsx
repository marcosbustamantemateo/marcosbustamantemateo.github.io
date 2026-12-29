import { renderToStaticMarkup } from "react-dom/server";
import type { Lang } from "./config";
import { Head } from "./head";
import { Home } from "./Home";
import { Layout } from "./Layout";
import { NotFound, Privacy } from "./Privacy";

export type PageId = "home:es" | "home:en" | "privacy:es" | "privacy:en" | "notFound:es";

/** Quita de cada icono lo que se repite más de cien veces: el trazo lo pone site.css y solo quedan los nombres que usa el estilo. */
const slim = (html: string) => html
  .replace(/ xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, "")
  .replace(/ fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide/g, ' class="lucide')
  .replace(/class="lucide([^"]*)"/g, (_, names: string) => `class="lucide${names.replace(/ lucide-(?!(?:play|pause|quote|check|copy)\b(?!-))[\w-]+/g, "")}"`);

/** Devuelve el HTML de una página. Lo llama el plugin de vite.config.ts. */
export function render(id: PageId, dev: boolean) {
  const [page, lang] = id.split(":") as ["home" | "privacy" | "notFound", Lang];
  return {
    head: renderToStaticMarkup(<Head page={page} lang={lang} dev={dev} />),
    body: slim(renderToStaticMarkup(
      <Layout lang={lang} page={page}>
        {page === "home" ? <Home lang={lang} /> : page === "privacy" ? <Privacy lang={lang} /> : <NotFound />}
      </Layout>,
    )),
  };
}
