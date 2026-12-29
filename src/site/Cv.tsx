import { renderToStaticMarkup } from "react-dom/server";
import { EMAIL, GITHUB, LINKEDIN, SITE_URL, type Lang } from "./config";
import { content, groupByEmployer } from "./content";
import { copy } from "./copy";
import { formatPeriod, parsePeriod } from "./period";

const bare = (url: string) => url.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "");

function Cv({ lang }: { lang: Lang }) {
  const t = copy[lang];
  const { about } = content;
  return (
    <>
      <header>
        <h1>{about.name}</h1>
        <p className="role">{about.title[lang]}</p>
        <p>
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a> <a href={SITE_URL}>{bare(SITE_URL)}</a>{" "}
          <a href={LINKEDIN}>{bare(LINKEDIN)}</a> <a href={GITHUB}>{bare(GITHUB)}</a> <span>{about.location[lang]}</span>
        </p>
      </header>
      {about.description[lang].split("\n\n").map((p) => <p key={p} className="intro">{p}</p>)}
      <h2>{t.experienceTitle}</h2>
      {groupByEmployer(content.work).map((employer) => (
        <section key={employer.id}>
          <h3>{employer.company}{employer.formerly && ` (${t.formerly} ${employer.formerly})`}</h3>
          {employer.roles.map((role) => (
            <div key={role.id} className="job">
              <h4>{role.position[lang]}<span>{formatPeriod(role.dates, lang)}</span></h4>
              <p>{role.description[lang]}</p>
            </div>
          ))}
          <p className="tech">{[...new Set(employer.roles.flatMap((r) => r.technologies))].join(", ")}</p>
        </section>
      ))}
      <h2>{t.stackCvTitle}</h2>
      <dl>
        <div><dt>{t.languages}</dt><dd>{content.languages.map((l) => l.name).join(", ")}</dd></div>
        {content.technologies.map((c) => <div key={c.id}><dt>{c.label[lang]}</dt><dd>{c.technologies.join(", ")}</dd></div>)}
      </dl>
      <h2>{t.educationTitle}</h2>
      {content.education.map((e) => (
        <div key={e.id} className="job">
          <h4>{e.degree[lang]}, {e.institution}<span>{formatPeriod(parsePeriod(e.period.es), lang)}</span></h4>
          <p>{e.description[lang]}</p>
        </div>
      ))}
    </>
  );
}

const STYLE = `
  @page { size: A4; margin: 14mm 16mm; }
  * { margin: 0; box-sizing: border-box; }
  body { font: 400 9.6pt/1.45 Archivo; color: #16262f; }
  h1 { font-size: 25pt; font-stretch: 125%; font-weight: 800; letter-spacing: -.03em; line-height: 1.1; }
  .role { font-size: 13pt; font-weight: 500; color: #45606d; margin: 1mm 0 2.5mm; }
  header p:last-child { display: flex; flex-wrap: wrap; gap: 0 5mm; font-size: 9pt; }
  a { color: #0a6286; text-decoration: none; }
  .intro { margin-top: 3mm; }
  h2 { font-size: 13pt; font-stretch: 125%; font-weight: 700; margin: 6mm 0 2mm; padding-top: 2.5mm; border-top: .3mm solid #9db1bb; break-after: avoid; }
  h3 { font-size: 11pt; font-weight: 700; margin-top: 3.2mm; break-after: avoid; }
  h4 { display: flex; justify-content: space-between; gap: 5mm; font-size: 9.6pt; font-weight: 600; }
  h4 span { font-weight: 400; color: #45606d; white-space: nowrap; }
  .job { break-inside: avoid; margin-top: 1.4mm; }
  .tech { color: #45606d; font-size: 8.8pt; margin-top: 1mm; }
  dl div { display: grid; grid-template-columns: 42mm 1fr; padding: .5mm 0; }
  dt { font-weight: 600; }`;

export const cvBody = (lang: Lang) => renderToStaticMarkup(<Cv lang={lang} />);
export const cvStyle = STYLE;
export const ogText = (lang: Lang) => ({
  name: content.about.name,
  title: content.about.title[lang],
});
