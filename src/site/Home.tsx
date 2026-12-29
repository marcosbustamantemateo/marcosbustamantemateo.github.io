import { Factory, MapPin, Package, Rocket, UsersRound } from "lucide-react";
import type { Lang } from "./config";
import { content, groupByEmployer } from "./content";
import { copy } from "./copy";
import { CareerBoard } from "./CareerBoard";
import { Hero } from "./Hero";
import { BrandIcon } from "./icons";
import { Order } from "./Order";
import { People } from "./People";
import { Projects } from "./Projects";
import { Services } from "./Services";
import { Stack } from "./Stack";

const STORY_ICONS: Record<string, React.ReactNode> = {
  factory: <Factory />,
  team: <UsersRound />,
  siemens: <BrandIcon id="siemens" />,
  dotnet: <BrandIcon id="dotnet" />,
  azure: <BrandIcon id="microsoftazure" />,
};

/** La historia en una frase: las palabras se encienden al bajar y se apagan al subir (src/client/motion.ts). */
function Story({ lang }: { lang: Lang }) {
  const t = copy[lang];
  const { experience, projects } = content.heroStats.displayFormat;
  return (
    <div className="story wrap">
      <p data-words>
        {t.story.flatMap((part, i) =>
          STORY_ICONS[part]
            ? [<span key={i} className={`story-icon story-${part}`} aria-hidden="true">{STORY_ICONS[part]}</span>, " "]
            : part.split(" ").flatMap((word, j) => [<span key={`${i}-${j}`}>{word}</span>, " "]),
        )}
      </p>
      <dl className="facts">
        <div data-r="left"><dt><Rocket /><span>{t.facts.experience}</span></dt><dd data-count>{experience}</dd></div>
        <div data-r="up"><dt><Package /><span>{t.facts.projects}</span></dt><dd data-count>{projects}</dd></div>
        <div data-r="right"><dt><MapPin /><span>{t.facts.location}</span></dt><dd>{content.about.location[lang]}</dd></div>
      </dl>
    </div>
  );
}

export function Home({ lang }: { lang: Lang }) {
  const t = copy[lang];
  return (
    <main id="main">
      <Hero lang={lang} t={t} />
      <div className="zone zone-ink">
        <Story lang={lang} />
        <CareerBoard employers={groupByEmployer(content.work)} lang={lang} t={t} />
      </div>
      <Services t={t} />
      <Projects lang={lang} t={t} />
      <Stack lang={lang} t={t} />
      <People lang={lang} t={t} />
      <Order lang={lang} t={t} />
    </main>
  );
}
