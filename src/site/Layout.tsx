import { ArrowUp, Cookie, FolderKanban, Github, Linkedin, Mail, Puzzle, Route, Send, Share2, Shapes } from "lucide-react";
import type { ReactNode } from "react";
import { EMAIL, GITHUB, LINKEDIN, PATHS, type Lang } from "./config";
import { copy } from "./copy";

interface Props {
  lang: Lang;
  page: keyof typeof PATHS | "notFound";
  children: ReactNode;
}

const NAV_ICONS = { experience: Route, services: Puzzle, projects: FolderKanban, stack: Shapes, contact: Send };

export function Layout({ lang, page, children }: Props) {
  const t = copy[lang];
  const other = lang === "es" ? "en" : "es";
  const home = page === "home" ? "" : PATHS.home[lang];

  return (
    <>
      <a className="skip" href="#main">{t.skip}</a>
      <header className="top">
        <a className="mark" href={page === "home" ? "#top" : PATHS.home[lang]} aria-label="Marcos Bustamante">
          <svg viewBox="0 0 48 52" aria-hidden="true"><path className="m-top" d="M24 2 46 13 24 24 2 13z" /><path className="m-left" d="M2 13l22 11v26L2 39z" /><path className="m-right" d="M46 13 24 24v26l22-11z" /></svg>
          <span>MB</span>
        </a>
        <nav className="nav" aria-label={t.menu}>
          <ul>
            {(Object.keys(NAV_ICONS) as (keyof typeof NAV_ICONS)[]).map((id) => {
              const Icon = NAV_ICONS[id];
              return <li key={id}><a href={`${home}#${id}`}><Icon /><span>{t.nav[id]}</span></a></li>;
            })}
          </ul>
        </nav>
        <a className="lang" data-lang={lang} href={PATHS[page === "notFound" ? "home" : page][other]} hrefLang={other} lang={other} aria-label={t.switchLangLabel} data-track="language_click" data-track-id={other}>
          <span>ES</span><span>EN</span>
        </a>
      </header>

      {children}

      <footer className="foot">
        <div className="road" aria-hidden="true" data-scrub="enter">
          <svg className="truck" viewBox="0 0 190 86">
            <rect className="t-box" x="2" y="6" width="118" height="62" rx="4" /><text x="61" y="48" textAnchor="middle">MB</text>
            <path className="t-cab" d="M124 24h34l24 24v20h-58z" /><path className="t-glass" d="M132 31h23l16 16h-39z" />
            {[34, 92, 152].map((cx) => <g key={cx} className="t-wheel"><circle cx={cx} cy="70" r="13" /><path d={`M${cx - 7} 70h14M${cx} 63v14`} /></g>)}
          </svg>
        </div>
        <div className="wrap foot-row">
          <p>© {new Date().getUTCFullYear()} Marcos Bustamante</p>
          <ul>
            {page !== "home" && (
              <>
                <li><a href={`mailto:${EMAIL}`} aria-label="Email" title="Email"><Mail /></a></li>
                <li><a href={LINKEDIN} target="_blank" rel="noopener" aria-label="LinkedIn" title="LinkedIn"><Linkedin /></a></li>
                <li><a href={GITHUB} target="_blank" rel="noopener" aria-label="GitHub" title="GitHub"><Github /></a></li>
              </>
            )}
            <li><button type="button" id="cookies-change" aria-label={t.cookies.change} title={t.cookies.change} hidden><Cookie /></button></li>
            <li><button type="button" id="share" aria-label={t.share} title={t.share} hidden data-copied={t.messages.copied}><Share2 /></button></li>
            <li><a href="#main" className="to-top" aria-label={t.top} title={t.top}><ArrowUp /></a></li>
          </ul>
        </div>
      </footer>

      <section id="cookies" className="cookies" aria-label={t.cookies.title} hidden>
        <Cookie aria-hidden="true" />
        <p>{t.cookies.text}</p>
        <div>
          <button type="button" className="button button-quiet" data-consent="no">{t.cookies.reject}</button>
          <button type="button" className="button button-quiet" data-consent="yes">{t.cookies.accept}</button>
        </div>
      </section>
    </>
  );
}
