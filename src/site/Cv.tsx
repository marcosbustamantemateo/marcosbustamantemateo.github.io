import { ArrowRight, BrainCircuit, Cloud, CodeXml, Cylinder, Droplets, Factory, Globe, GraduationCap, Handshake, Linkedin, Mail, MapPin, Rocket, Sprout, type LucideIcon } from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";
import { careerPlan, type Row } from "./career";
import { EMAIL, GITHUB, LINKEDIN, SITE_URL, type Lang } from "./config";
import { content, groupByEmployer } from "./content";
import { copy } from "./copy";
import { BrandIcon, CATEGORY_ICONS, TechList } from "./icons";
import { LogoMark } from "./Logo";
import { formatPeriod } from "./period";

const bare = (url: string) => url.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "");
const FOCUS_ICONS: Record<string, LucideIcon> = { industry: Factory, cloud: Cloud, ai: BrainCircuit, clients: Handshake };
const CLIENT_ICONS: Record<string, LucideIcon> = { oil: Droplets, plastic: Cylinder, field: Sprout };

/** Un puesto o una empresa, con los ascensos del más reciente al más antiguo. */
function Job({ row, lang }: { row: Row; lang: Lang }) {
  const [name, formerly] = row.name.split(" (");
  return (
    <section className={`job is-${row.kind}`}>
      <header>
        <span className="logo">{row.logo}</span>
        <h3>{name}{formerly && <small> ({formerly}</small>}</h3>
        <p className="dates">{formatPeriod(row.dates, lang)}</p>
      </header>
      <div>
        {[...row.steps].reverse().map((step) => (
          <div key={step.id} className="role">
            <h4>{step.title}{row.steps.length > 1 && <span className="dates">{formatPeriod(step.dates, lang)}</span>}</h4>
            <p>{step.text}</p>
          </div>
        ))}
        <TechList names={row.tech} />
      </div>
    </section>
  );
}

/** El CV en dos hojas A4, con los mismos datos, colores e iconos que la web. El estilo está en cv.css. */
function Cv({ lang }: { lang: Lang }) {
  const t = copy[lang], { about } = content;
  const { rows, years, axisStart, x, barEnd } = careerPlan(groupByEmployer(content.work), lang, t);
  const jobs = rows.filter((r) => r.kind !== "study"), studies = rows.filter((r) => r.kind === "study");
  const home = `${SITE_URL}/${lang === "es" ? "" : `${lang}/`}`;
  const [first, ...last] = about.name.split(" ");
  return (
    <>
      <div className="page">
        <header className="hero">
          <h1>{first} <br />{last.join(" ")}</h1>
          <p className="title">{about.title[lang]}</p>
          <ul className="contact">
            <li><a href={`mailto:${EMAIL}`}><Mail />{EMAIL}</a></li>
            <li><a href={home}><Globe />{bare(SITE_URL)}</a></li>
            <li><a href={LINKEDIN}><Linkedin />{bare(LINKEDIN)}</a></li>
            <li><a href={GITHUB}><BrandIcon id="github" />{bare(GITHUB)}</a></li>
          </ul>
          <img className="factory" src="factory" alt="" />
          <a className="mark" href={home} aria-label={bare(SITE_URL)}><LogoMark /></a>
        </header>
        <div className="tape" />
        <ul className="focus">
          {about.focus.map((f) => {
            const Icon = FOCUS_ICONS[f.icon];
            return <li key={f.icon}><Icon /><h3>{f.title[lang]}</h3><p>{f.text[lang]}</p></li>;
          })}
        </ul>
        <section className="ink">
          <div className="ink-head">
            <h2>{t.experienceTitle}</h2>
            <ul className="facts">
              <li><Rocket /><b>{content.heroStats.displayFormat.experience}</b> {t.facts.experience}</li>
              <li><MapPin /><b>{about.location[lang]}</b></li>
            </ul>
          </div>
          <div className="board" aria-hidden="true">
            <div className="axis">{years.map((year) => <span key={year}>{year}</span>)}</div>
            {rows.map((row) => (
              <div key={row.id} className={`line is-${row.kind}`}>
                <span className="logo">{row.logo}</span><span className="name">{row.name.replace(/ \(.*/, "")}</span>
                <svg width="100%" height="100%">
                  {years.map((year) => <line key={year} x1={x(year * 12)} x2={x(year * 12)} y1="0" y2="100%" />)}
                  {row.steps.map((step, i) => {
                    const height = row.kind === "study" ? 100 : (100 * (i + 1)) / row.steps.length;
                    return <rect key={step.id} x={x(step.dates.start)} width={x(axisStart + barEnd(row, i) - step.dates.start)} y={`${100 - height}%`} height={`${height}%`} />;
                  })}
                </svg>
              </div>
            ))}
          </div>
        </section>
        <div className="jobs" data-end>{jobs.slice(0, 2).map((row) => <Job key={row.id} row={row} lang={lang} />)}</div>
      </div>

      <div className="page">
        <section className="ink">
          <h2>{t.cvPage.clients}</h2>
          <ul className="clients">
            {content.clients.map((c) => {
              const Icon = CLIENT_ICONS[c.icon];
              return (
                <li key={c.id} className={`is-${c.icon}`}>
                  <span className="logo"><Icon /></span>
                  <h3>{c.logo ? <img src={`/images/clients/${c.id}.webp`} alt={c.name} /> : c.name}</h3>
                  <p>{c.place[lang]}</p>
                </li>
              );
            })}
          </ul>
        </section>
        <h2>{t.cvPage.earlier}</h2>
        <div className="jobs is-pair">{jobs.slice(2).map((row) => <Job key={row.id} row={row} lang={lang} />)}</div>
        <h2>{t.stackCvTitle}</h2>
        <dl className="stack">
          {[{ id: "languages", label: t.languages, names: content.languages.map((l) => l.name) },
            ...content.technologies.map((c) => ({ id: c.id, label: c.label[lang], names: c.technologies }))].map(({ id, label, names }) => {
            const Icon = CATEGORY_ICONS[id] ?? CodeXml;
            return <div key={id}><dt><Icon />{label}</dt><dd><TechList names={names} /></dd></div>;
          })}
        </dl>
        <h2>{t.educationTitle}</h2>
        <ul className="studies">
          {studies.flatMap((row) => [...row.steps].reverse().map((step) => (
            <li key={step.id}>
              <GraduationCap /><h3>{step.title}</h3>
              <p><b>{row.name}</b> <span className="dates">{formatPeriod(step.dates, lang)}</span></p>
              <p>{step.text}</p>
            </li>
          )))}
        </ul>
        <footer data-end>
          <p>{t.cvPage.more}</p>
          <a className="button" href={`${home}#projects`}>{bare(SITE_URL)}<ArrowRight /></a>
        </footer>
        <div className="tape" />
      </div>
    </>
  );
}

export const cvBody = (lang: Lang) => renderToStaticMarkup(<Cv lang={lang} />);
export const ogText = (lang: Lang) => ({
  name: content.about.name,
  title: content.about.title[lang],
});
