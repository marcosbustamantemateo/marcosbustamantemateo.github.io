import { Fragment } from "react";
import { EMAIL, PATHS, type Lang } from "./config";
import { copy } from "./copy";

const withEmail = (text: string) =>
  text.split("{email}").map((part, i) => (
    <Fragment key={i}>{i > 0 && <a href={`mailto:${EMAIL}`}>{EMAIL}</a>}{part}</Fragment>
  ));

export function Privacy({ lang }: { lang: Lang }) {
  const t = copy[lang].privacy;
  return (
    <main id="main" className="wrap page prose">
      <h1>{t.title}</h1>
      {t.sections.map((s) => (
        <section key={s.title}>
          <h2>{s.title}</h2>
          {s.text.map((p) => <p key={p}>{withEmail(p)}</p>)}
        </section>
      ))}
      <p><a href={PATHS.home[lang]}>{t.back}</a></p>
    </main>
  );
}

export function NotFound() {
  return (
    <main id="main" className="wrap page prose">
      {(["es", "en"] as const).map((lang) => (
        <section key={lang} lang={lang}>
          {lang === "es" ? <h1>{copy.es.notFound.title}</h1> : <h2>{copy.en.notFound.title}</h2>}
          <p>{copy[lang].notFound.text} <a href={PATHS.home[lang]}>{copy[lang].notFound.link}</a></p>
        </section>
      ))}
    </main>
  );
}
