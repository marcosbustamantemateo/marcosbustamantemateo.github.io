import type { ReactNode } from "react";
import { EMAIL, GITHUB, LINKEDIN, PATHS, SOURCE_CODE, type Lang } from "./config";
import { copy } from "./copy";

interface Props {
  lang: Lang;
  page: keyof typeof PATHS | "notFound";
  children: ReactNode;
}

export function Layout({ lang, page, children }: Props) {
  const t = copy[lang];
  const other = lang === "es" ? "en" : "es";
  const home = page === "home" ? "" : PATHS.home[lang];
  const nav = (Object.keys(t.nav) as (keyof typeof t.nav)[]).map((id) => (
    <li key={id}><a href={`${home}#${id}`}>{t.nav[id]}</a></li>
  ));

  return (
    <>
      <a className="skip" href="#main">{t.skip}</a>
      <header className="top">
        <div className="wrap top-row">
          <a className="mark" href={PATHS.home[lang]} aria-label="Marcos Bustamante">MB</a>
          <nav className="nav-wide" aria-label={t.menu}><ul>{nav}</ul></nav>
          <a className="lang" href={PATHS[page === "notFound" ? "home" : page][other]} hrefLang={other} lang={other} aria-label={t.switchLangLabel} data-track="language_click" data-track-id={other}>{t.switchLang}</a>
          <details className="nav-small">
            <summary>{t.menu}</summary>
            <nav aria-label={t.menu}><ul>{nav}</ul></nav>
          </details>
        </div>
      </header>

      {children}

      <footer className="wrap foot">
        <ul>
          <li><a href={`mailto:${EMAIL}`} data-track="contact_click" data-track-id="email">Email</a></li>
          <li><a href={LINKEDIN} target="_blank" rel="noopener">LinkedIn</a></li>
          <li><a href={GITHUB} target="_blank" rel="noopener">GitHub</a></li>
          <li><button type="button" id="share" hidden data-copied={t.messages.copied}>{t.share}</button></li>
          <li><a href={PATHS.privacy[lang]}>{t.form.privacyLink}</a></li>
          <li><button type="button" id="cookies-change" hidden>{t.cookies.change}</button></li>
        </ul>
        <p>© {new Date().getUTCFullYear()} Marcos Bustamante. {t.footerNote} <a href={SOURCE_CODE}>{t.footerSource}</a></p>
      </footer>

      <section id="cookies" className="cookies" aria-label={t.cookies.title} hidden>
        <p>{t.cookies.text}</p>
        <div>
          <button type="button" className="button button-quiet" data-consent="no">{t.cookies.reject}</button>
          <button type="button" className="button button-quiet" data-consent="yes">{t.cookies.accept}</button>
        </div>
      </section>
    </>
  );
}
