import { ExternalLink, PackagePlus, Send } from "lucide-react";
import type { Lang } from "./config";
import { content } from "./content";
import type { Copy } from "./copy";
import { TechList } from "./icons";
import { projectImage } from "./images";

/** Los proyectos van sobre una cinta que avanza al bajar la página y retrocede al subir. */
export function Projects({ lang, t }: { lang: Lang; t: Copy }) {
  return (
    <section id="projects" className="zone zone-light belt" aria-labelledby="projects-title" data-belt>
      <div className="belt-view">
        <h2 id="projects-title" className="wrap" data-r="left">{t.projectsTitle}</h2>
        <ul className="belt-items">
          {content.projects.map((project) => {
            const title = lang === "en" ? project.titleEn || project.title : project.title;
            const live = project.link && !project.comingSoon;
            return (
              <li key={project.id} className="crate">
                <div className="crate-screen">
                  <span className="crate-bar" aria-hidden="true"><i /><i /><i /></span>
                  <img {...projectImage(project.imageUrl)} alt="" loading="lazy" decoding="async" width="1200" height="750" />
                </div>
                <div className="crate-body">
                  <h3>
                    {live ? (
                      <a href={project.link} target="_blank" rel="noopener" data-track="project_click" data-track-id={project.title}>
                        {title}<span className="visually-hidden"> {t.newTab}</span>
                      </a>
                    ) : title}
                  </h3>
                  <p>{project.description[lang]}</p>
                  <div className="crate-foot">
                    <TechList names={project.technologies} />
                    {live ? <span className="crate-open" aria-hidden="true"><ExternalLink />{t.open}</span> : <span>{t.comingSoon}</span>}
                  </div>
                </div>
              </li>
            );
          })}
          <li className="crate crate-yours">
            <PackagePlus aria-hidden="true" />
            <h3>{t.yours.title}</h3>
            <a className="button" href="#contact"><Send />{t.yours.action}</a>
          </li>
        </ul>
        <div className="belt-rollers" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} />)}</div>
      </div>
    </section>
  );
}
