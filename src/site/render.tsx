import { renderToStaticMarkup } from "react-dom/server";
import type { Lang } from "./config";
import { Head } from "./head";
import { Home } from "./Home";
import { Layout } from "./Layout";
import { NotFound, Privacy } from "./Privacy";

export type PageId = "home:es" | "home:en" | "privacy:es" | "privacy:en" | "notFound:es";

/** Devuelve el HTML de una página. Lo llama el plugin de vite.config.ts. */
export function render(id: PageId, dev: boolean) {
  const [page, lang] = id.split(":") as ["home" | "privacy" | "notFound", Lang];
  return {
    head: renderToStaticMarkup(<Head page={page} lang={lang} dev={dev} />),
    body: renderToStaticMarkup(
      <Layout lang={lang} page={page}>
        {page === "home" ? <Home lang={lang} /> : page === "privacy" ? <Privacy lang={lang} /> : <NotFound />}
      </Layout>,
    ),
  };
}
