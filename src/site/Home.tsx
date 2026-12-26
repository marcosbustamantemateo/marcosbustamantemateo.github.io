import { CV_FILES, EMAIL, GITHUB, LINKEDIN, PATHS, type Lang } from "./config";
import { content, groupByEmployer } from "./content";
import { copy } from "./copy";
import { formatPeriod, parsePeriod } from "./period";
import { CareerBoard } from "./CareerBoard";
import { projectImage, testimonialImage } from "./images";

export function Home({ lang }: { lang: Lang }) {
  const t = copy[lang];
  const { about, heroStats } = content;
  const employers = groupByEmployer(content.work);

  return (
    <main id="main">
      <div className="hero wrap">
        <h1>
          {about.name}
          <span>{about.title[lang]}</span>
        </h1>
        <p className="lead">{about.subtitle[lang]}</p>
        <p className="actions">
          <a className="button" href="#contact">{t.write}</a>
          <a className="button button-quiet" href={CV_FILES[lang]} data-track="cv_download" data-track-id={lang}>{t.cv}</a>
        </p>
        <CareerBoard employers={employers} lang={lang} t={t} />
      </div>

      <section className="wrap split" aria-labelledby="about-title">
        <h2 id="about-title">{t.aboutTitle}</h2>
        <div>
          <div className="prose">
            {about.description[lang].split("\n\n").map((p) => <p key={p}>{p}</p>)}
            <p>{about.commitment[lang]}</p>
          </div>
          <dl className="facts">
            <div><dt>{t.facts.experience}</dt><dd>{heroStats.displayFormat.experience}</dd></div>
            <div><dt>{t.facts.projects}</dt><dd>{heroStats.displayFormat.projects}</dd></div>
            <div><dt>{t.facts.location}</dt><dd>{about.location[lang]}</dd></div>
          </dl>
        </div>
      </section>

      <section id="services" className="wrap split" aria-labelledby="services-title">
        <h2 id="services-title">{t.servicesTitle}</h2>
        <ul className="services">
          {t.services.map((s) => (
            <li key={s.title}>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="experience" className="wrap split" aria-labelledby="experience-title">
        <h2 id="experience-title">{t.experienceTitle}</h2>
        <ol className="employers">
          {employers.map((employer) => (
            <li key={employer.id} id={employer.id} className={employer.dates.end === null ? "is-active" : undefined}>
              <h3>{employer.company}</h3>
              {employer.roles.map((role) => (
                <div key={role.id} className="role">
                  <h4>{role.position[lang]}</h4>
                  <p className="dates">{formatPeriod(role.dates, lang)}</p>
                  <p>{role.description[lang]}</p>
                </div>
              ))}
              <p className="tech">{[...new Set(employer.roles.flatMap((r) => r.technologies))].join(", ")}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="projects" className="wrap" aria-labelledby="projects-title">
        <h2 id="projects-title">{t.projectsTitle}</h2>
        <p className="section-intro">{t.projectsIntro}</p>
        <ul className="projects">
          {content.projects.map((project) => {
            const title = lang === "en" ? project.titleEn || project.title : project.title;
            const body = (
              <>
                <img {...projectImage(project.imageUrl)} alt="" loading="lazy" decoding="async" width="1200" height="750" />
                <h3>{title}</h3>
              </>
            );
            return (
              <li key={project.id}>
                {project.link && !project.comingSoon ? (
                  <a href={project.link} target="_blank" rel="noopener" data-track="project_click" data-track-id={project.title}>
                    {body}
                    <span className="visually-hidden">{t.newTab}</span>
                  </a>
                ) : (
                  <>{body}<p className="soon">{t.comingSoon}</p></>
                )}
                <p>{project.description[lang]}</p>
                <p className="tech">{project.technologies.join(", ")}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <section id="stack" className="wrap split" aria-labelledby="stack-title">
        <h2 id="stack-title">{t.stackTitle}</h2>
        <dl className="stack">
          <div>
            <dt>{t.languages}</dt>
            <dd>{content.languages.map((l) => l.name).join(", ")}</dd>
          </div>
          {content.technologies.map((category) => (
            <div key={category.id}>
              <dt>{category.label[lang]}</dt>
              <dd>{category.technologies.join(", ")}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="wrap" aria-labelledby="testimonials-title">
        <h2 id="testimonials-title">{t.testimonialsTitle}</h2>
        <ul className="testimonials">
          {content.testimonials.map((item) => (
            <li key={item.id}>
              <figure>
                <blockquote>{item.content[lang]}</blockquote>
                <figcaption>
                  <img src={testimonialImage(item)} alt="" loading="lazy" decoding="async" width="48" height="48" />
                  {item.linkedin ? (
                    <a href={item.linkedin} target="_blank" rel="noopener">
                      {item.name}
                      <span className="visually-hidden"> LinkedIn {t.newTab}</span>
                    </a>
                  ) : item.name}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap split" aria-labelledby="education-title">
        <h2 id="education-title">{t.educationTitle}</h2>
        <ul className="education">
          {content.education.map((item) => (
            <li key={item.id}>
              <h3>{item.degree[lang]}</h3>
              <p className="dates">{item.institution}, {formatPeriod(parsePeriod(item.period.es), lang)}</p>
              <p>{item.description[lang]}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="contact" className="contact" aria-labelledby="contact-title">
        <div className="wrap split">
          <div>
            <h2 id="contact-title">{t.contactTitle}</h2>
            <p>{t.contactIntro}</p>
            <ul className="links">
              <li><a href={`mailto:${EMAIL}`} data-track="contact_click" data-track-id="email">{EMAIL}</a></li>
              <li><a href={LINKEDIN} target="_blank" rel="me noopener" data-track="contact_click" data-track-id="linkedin">LinkedIn</a></li>
              <li><a href={GITHUB} target="_blank" rel="me noopener" data-track="contact_click" data-track-id="github">GitHub</a></li>
            </ul>
          </div>
          <form id="contact-form" data-email={EMAIL} data-messages={JSON.stringify(t.messages)}>
            <div className="field">
              <label htmlFor="name">{t.form.name}</label>
              <input id="name" name="name" type="text" autoComplete="name" required minLength={2} maxLength={100} aria-describedby="name-error" />
              <p className="error" id="name-error" />
            </div>
            <div className="field">
              <label htmlFor="email">{t.form.email}</label>
              <input id="email" name="email" type="email" autoComplete="email" inputMode="email" required maxLength={200} aria-describedby="email-error" />
              <p className="error" id="email-error" />
            </div>
            <div className="field">
              <label htmlFor="message">{t.form.message}</label>
              <p className="hint" id="message-hint">{t.form.messageHint}</p>
              <textarea id="message" name="message" rows={6} required minLength={10} maxLength={4000} aria-describedby="message-hint message-error" />
              <p className="error" id="message-error" />
            </div>
            <div className="trap" aria-hidden="true">
              <label htmlFor="website">{t.form.trap}</label>
              <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
            </div>
            {/* Lo activa src/client/contact.ts: sin JavaScript, el contacto es el email de al lado. */}
            <button className="button" type="submit" disabled>{t.form.submit}</button>
            <p className="hint">{t.form.privacy} <a href={PATHS.privacy[lang]}>{t.form.privacyLink}</a></p>
            <p id="form-status" role="status" />
          </form>
        </div>
      </section>
    </main>
  );
}
