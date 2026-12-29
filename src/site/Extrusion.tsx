import { Container, Cylinder, Disc3, Forklift } from "lucide-react";
import type { Copy } from "./copy";
import { Maqueta } from "./Maqueta";

/** Una línea de film de plástico que se cambia en marcha y rastrea sus bobinas. La dibuja src/client/extrusora.ts. */
export function Extrusion({ t }: { t: Copy }) {
  const { extrusion } = t, { stages } = extrusion;
  return (
    <section className="zone zone-orange mill" aria-labelledby="extrusion-title">
      <div className="wrap mill-head">
        <h2 id="extrusion-title" data-r="left">{extrusion.title}</h2>
        <p data-r="right">{extrusion.intro}</p>
      </div>
      <Maqueta t={t} data={{ "data-extrusion": JSON.stringify(extrusion.live) }} label={extrusion.label} ready={extrusion.live.ready} stages={[
        { id: "kg", icon: Container, text: stages.kg, size: ["layers", 3] },
        { id: "metres", icon: Cylinder, text: stages.metres, control: (
          <div className="stepper films" role="group" aria-label={stages.metres.control}>
            {extrusion.colors.map((name, i) => <button key={name} type="button" data-film={i} aria-pressed={i === 0} aria-label={name} title={name} />)}
          </div>
        ) },
        { id: "reels", icon: Disc3, text: stages.reels, size: ["lanes", 2] },
        { id: "pallets", icon: Forklift, text: stages.pallets },
      ]} />
    </section>
  );
}
