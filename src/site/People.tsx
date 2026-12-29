import { Linkedin, Quote } from "lucide-react";
import type { Lang } from "./config";
import { content } from "./content";
import type { Copy } from "./copy";
import { testimonialImage } from "./images";

/** Se toca una cara y habla. Sin JavaScript se leen todos los mensajes seguidos. */
export function People({ lang, t }: { lang: Lang; t: Copy }) {
  const people = content.testimonials;
  return (
    <section className="zone zone-light people" aria-labelledby="people-title">
      <div className="wrap">
        <h2 id="people-title" data-r="right">{t.testimonialsTitle}</h2>
        <div className="faces" role="group" aria-label={t.testimonialsTitle}>
          {people.map((p, i) => (
            <button key={p.id} type="button" aria-pressed={i === 0} aria-controls={`voz-${p.id}`} data-r={i % 2 ? "up" : "down"}>
              <img src={testimonialImage(p)} alt="" loading="lazy" decoding="async" width="144" height="144" />
              <span>{p.name}</span>
            </button>
          ))}
        </div>
        <div className="voices" data-r="up">
          {people.map((p, i) => (
            <figure key={p.id} id={`voz-${p.id}`} data-voice={i === 0 ? "on" : "off"}>
              <Quote aria-hidden="true" />
              <blockquote>{p.content[lang]}</blockquote>
              <figcaption>
                {p.name}
                {p.linkedin && <a href={p.linkedin} target="_blank" rel="noopener" aria-label={`${p.name}, LinkedIn ${t.newTab}`}><Linkedin /></a>}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
