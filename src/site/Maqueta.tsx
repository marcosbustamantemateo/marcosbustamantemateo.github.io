import { Droplets, Minus, MousePointerClick, Plus, Route, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { Copy } from "./copy";

/** Una zona de la planta: su contador y lo que se puede cambiar en ella. */
export interface Stage {
  id: string;
  icon: LucideIcon;
  text: { name: string; unit: string; control: string };
  /** Botones de quitar y añadir, con lo que hay al empezar. */
  size?: [what: string, start: number];
  /** Otro mando en su lugar. Sin él ni tamaño, el botón de rastrear. */
  control?: ReactNode;
}

/** Una planta en miniatura que se maneja. La dibuja src/client: los mandos son botones normales. */
export function Maqueta({ t, data, label, ready, stages }: { t: Copy; data: Record<string, string>; label: string; ready: string; stages: Stage[] }) {
  const { less, more, note } = t.mill;
  return (
    <div className="mill-plant" {...data}>
      <canvas role="img" aria-label={label} />
      <div className="wrap" data-r="up">
        <p className="mill-status" role="status"><MousePointerClick /><span>{ready}</span></p>
        <ol className="mill-desk">
          {stages.map(({ id, icon: Icon, text, size, control }) => (
            <li key={id}>
              <h3><Icon />{text.name}</h3>
              <p className="mill-count"><strong data-count-of={id}>–</strong> {text.unit}</p>
              {size ? (
                <div className="stepper" role="group" aria-label={text.control} data-size={size[0]}>
                  <button type="button" aria-label={`${less}: ${text.control}`}><Minus /></button>
                  <span><output>{size[1]}</output> {text.control}</span>
                  <button type="button" aria-label={`${more}: ${text.control}`}><Plus /></button>
                </div>
              ) : control ?? <button type="button" className="mill-trace" data-trace aria-pressed="false"><Route />{text.control}</button>}
            </li>
          ))}
        </ol>
        <p className="mill-note"><Droplets />{note}</p>
      </div>
    </div>
  );
}
