import { Droplets, ExternalLink, Minus, MousePointerClick, Plus, Route, Settings2, Tractor, Truck, Warehouse, type LucideIcon } from "lucide-react";
import type { Copy } from "./copy";

/** Caso público de Ansotec sobre una de las plantas donde funciona el producto. */
const CASE_URL = "https://ansotec.com/la-excelencia-en-el-sector-oleicola-el-caso-de-exito-de-grupo-de-prado-la-digitalizacion-y-la-almazara-conectada-4-0-de-ansotec/";

/** Las cuatro zonas de una almazara: su contador y lo que se puede cambiar en cada una. */
const STAGES: { id: keyof Copy["mill"]["stages"]; icon: LucideIcon; size?: string; start?: string }[] = [
  { id: "received", icon: Tractor, size: "hoppers", start: "3" },
  { id: "yield", icon: Settings2, size: "lines", start: "2" },
  { id: "oil", icon: Warehouse, size: "tanks", start: "4" },
  { id: "shipped", icon: Truck },
];

/** Una almazara que se monta a medida y rastrea su aceite. La dibuja src/client/almazara.ts. */
export function Mill({ t }: { t: Copy }) {
  const { mill } = t;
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
      </div>
      <div className="mill-plant" data-mill={JSON.stringify(mill.live)}>
        <canvas role="img" aria-label={mill.label} />
        <div className="wrap" data-r="up">
          <p className="mill-status" role="status"><MousePointerClick /><span>{mill.live.ready}</span></p>
          <ol className="mill-desk">
            {STAGES.map(({ id, icon: Icon, size, start }) => {
              const stage = mill.stages[id];
              return (
                <li key={id}>
                  <h3><Icon />{stage.name}</h3>
                  <p className="mill-count"><strong data-count-of={id}>–</strong> {stage.unit}</p>
                  {size ? (
                    <div className="stepper" role="group" aria-label={stage.control} data-size={size}>
                      <button type="button" aria-label={`${mill.less}: ${stage.control}`}><Minus /></button>
                      <span><output>{start}</output> {stage.control}</span>
                      <button type="button" aria-label={`${mill.more}: ${stage.control}`}><Plus /></button>
                    </div>
                  ) : (
                    <button type="button" className="mill-trace" data-trace aria-pressed="false"><Route />{stage.control}</button>
                  )}
                </li>
              );
            })}
          </ol>
          <p className="mill-note"><Droplets />{mill.note}</p>
        </div>
      </div>
    </section>
  );
}
