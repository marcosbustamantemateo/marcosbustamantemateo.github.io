import { CodeXml, Shapes, Wrench } from "lucide-react";
import type { Lang } from "./config";
import { content } from "./content";
import type { Copy } from "./copy";
import { CATEGORY_ICONS, TechIcon, shortName } from "./icons";

/** Las tecnologías son piezas que caen, chocan y se lanzan (src/client/pit.ts). Sin JavaScript quedan como una lista. */
export function Stack({ lang, t }: { lang: Lang; t: Copy }) {
  const groups = [
    { id: "languages", label: t.languages, Icon: CodeXml, names: content.languages.map((l) => l.name) },
    ...content.technologies.map((c) => ({ id: c.id, label: c.label[lang], Icon: CATEGORY_ICONS[c.id] ?? Wrench, names: c.technologies })),
  ];
  return (
    <section id="stack" className="zone zone-mint" aria-labelledby="stack-title">
      <div className="wrap">
        <div className="pit-head">
          <h2 id="stack-title" data-r="left">{t.stackTitle}</h2>
          <p className="if-motion" data-r="right">{t.stackHint}</p>
        </div>
        <div className="pit-filters" role="group" aria-label={t.stackTitle} data-r="up">
          <button type="button" data-group="" aria-pressed="true"><Shapes />{t.all}</button>
          {groups.map(({ id, label, Icon }) => <button key={id} type="button" data-group={id} aria-pressed="false"><Icon />{label}</button>)}
        </div>
        <ul className="pit">
          {groups.flatMap(({ id, names }) => names.map((name) => (
            <li key={`${id}-${name}`} data-group={id}><TechIcon name={name} /><span>{shortName(name)}</span></li>
          )))}
        </ul>
      </div>
    </section>
  );
}
