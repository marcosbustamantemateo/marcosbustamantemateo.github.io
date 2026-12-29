import { Bot, Download, FastForward, MousePointerClick, PackageCheck, Pause, Play, ScanEye, SprayCan, Stamp, Send } from "lucide-react";
import { CV_FILES, type Lang } from "./config";
import { content } from "./content";
import type { Copy } from "./copy";

const STATIONS = { press: Stamp, robot: Bot, paint: SprayCan, quality: ScanEye, pack: PackageCheck };

/** Portada: una fábrica que se maneja. La dibuja src/client/factory.ts; los mandos son botones normales. */
export function Hero({ lang, t }: { lang: Lang; t: Copy }) {
  const { plant } = t;
  return (
    <section className="hero" id="top">
      <div className="hero-text wrap">
        <h1>
          <span className="line"><span>{content.about.name.split(" ")[0]}</span></span>{" "}
          <span className="line"><span>{content.about.name.split(" ").slice(1).join(" ")}</span></span>
        </h1>
        <div className="hero-side">
          <p className="hero-role">{content.about.title[lang]}</p>
          <p>{t.hero} <span className="if-motion">{t.heroTry}</span></p>
          <p className="actions">
            <a className="button" href="#contact"><Send />{t.write}</a>
            <a className="button button-quiet" href={CV_FILES[lang]} data-track="cv_download" data-track-id={lang}><Download />{t.cv}</a>
          </p>
        </div>
      </div>

      <div className="plant" data-plant={JSON.stringify(plant)}>
        <canvas role="img" aria-label={plant.label} />
        <div className="desk" role="group" aria-label={plant.controls}>
          <p className="desk-status" role="status"><MousePointerClick /><span>{plant.hint}</span></p>
          <div className="desk-keys">
            {(Object.keys(STATIONS) as (keyof typeof STATIONS)[]).map((id) => {
              const Icon = STATIONS[id];
              return (
                <button key={id} type="button" data-station={id} aria-pressed="false">
                  <Icon /><span>{plant.stations[id]}</span>
                </button>
              );
            })}
          </div>
          <div className="desk-colors" role="group" aria-labelledby="desk-color">
            <span id="desk-color">{plant.color}</span>
            {plant.colors.map((name, i) => (
              <button key={name} type="button" data-color={i} aria-pressed={i === 0} aria-label={name} title={name} />
            ))}
          </div>
          <div className="desk-run">
            <button type="button" data-run aria-label={plant.pause}><Pause /><Play /></button>
            <button type="button" data-speed aria-label={plant.speed} aria-pressed="false"><FastForward /></button>
          </div>
          <dl className="desk-kpi">
            <div className="kpi-oee" title={plant.oeeLong}>
              <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" pathLength="100" /><circle data-ring cx="20" cy="20" r="16" pathLength="100" /></svg>
              <dt>{plant.oee}</dt><dd data-oee>100 %</dd>
            </div>
            <div><dt>{plant.units}</dt><dd data-units>0</dd></div>
          </dl>
        </div>
      </div>
      <div className="tape" aria-hidden="true" data-scrub="through" />
    </section>
  );
}
