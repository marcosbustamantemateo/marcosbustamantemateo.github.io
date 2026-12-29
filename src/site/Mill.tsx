import { CalendarDays, ExternalLink, Settings2, Tractor, Truck, Warehouse, Zap } from "lucide-react";
import type { Copy } from "./copy";
import { Maqueta } from "./Maqueta";

/** Caso público de Ansotec sobre una de las plantas donde funciona el producto. */
const CASE_URL = "https://ansotec.com/la-excelencia-en-el-sector-oleicola-el-caso-de-exito-de-grupo-de-prado-la-digitalizacion-y-la-almazara-conectada-4-0-de-ansotec/";

/** Una almazara que se monta a medida y rastrea su aceite. La dibuja src/client/almazara.ts. */
export function Mill({ t }: { t: Copy }) {
  const { mill } = t, { stages, time } = mill;
  return (
    <section className="zone zone-olive mill" aria-labelledby="mill-title">
      <div className="wrap mill-head">
        <h2 id="mill-title" data-r="left">{mill.title}</h2>
        <div data-r="right">
          <p>{mill.intro}</p>
          <a className="button button-quiet" href={CASE_URL} target="_blank" rel="noopener" data-track="project_click" data-track-id="Almazara">
            <ExternalLink />{mill.link}<span className="visually-hidden"> {t.newTab}</span>
          </a>
        </div>
        <div className="mill-time" data-scrub="through">
          <h3>{time.title}</h3>
          <p><CalendarDays /><span>{time.before[0]}</span><i aria-hidden="true" /><strong>{time.before[1]}</strong></p>
          <p><Zap /><span>{time.after[0]}</span><i aria-hidden="true" /><strong>{time.after[1]}</strong></p>
        </div>
      </div>
      <Maqueta t={t} data={{ "data-mill": JSON.stringify(mill.live) }} label={mill.label} ready={mill.live.ready} stages={[
        { id: "received", icon: Tractor, text: stages.received, size: ["hoppers", 3] },
        { id: "yield", icon: Settings2, text: stages.yield, size: ["lines", 2] },
        { id: "oil", icon: Warehouse, text: stages.oil, size: ["tanks", 4] },
        { id: "shipped", icon: Truck, text: stages.shipped },
      ]} />
    </section>
  );
}
