/** Una línea de extrusión sin dibujo: granza, film, bobinas y palés. Cada bobina recuerda de qué se hizo. */
export const EXTRUSION_LIMITS = { layers: [1, 3], lanes: [1, 3] } as const;
export type LineSize = keyof typeof EXTRUSION_LIMITS;

export interface Recipe { layers: number; colour: number }
/** Bobinas que se enrollan a la vez, una por cada corte del film. `size` va de 0 a 1. */
export interface Batch extends Recipe { id: number; lanes: number; size: number }
export interface Moving { batch: Batch; at: number }

/** Segundos que tarda un cambio en llegar de los silos a cada punto de la línea. */
export const DELAY = { bubble: 1, winder: 4 };
export const PALLET = 3, METRES = 1200;
const WIND_TIME = 5.5, KG = 60, GAP = 0.45, SCRAP = 0.12;

export class Extrusion {
  lanes = 2;
  time = 0;
  moving: Moving[] = [];
  pallet: Batch[] = [];
  /** El palé lleno se va: de 0 a 2. */
  leaving: number | null = null;
  kg = 0; metres = 0; reels = 0; pallets = 0;
  private next = 1;
  private changes: { at: number; recipe: Recipe }[] = [{ at: -Infinity, recipe: { layers: 3, colour: 0 } }];
  winding: Batch = this.fresh();

  get wanted() { return this.changes[this.changes.length - 1].recipe; }
  size(what: LineSize) { return what === "lanes" ? this.lanes : this.wanted.layers; }

  /** Lo que pasa ahora por un punto de la línea es lo que se pidió hace `delay` segundos. */
  look(delay: number): Recipe {
    for (let i = this.changes.length - 1; i > 0; i--) if (this.changes[i].at <= this.time - delay) return this.changes[i].recipe;
    return this.changes[0].recipe;
  }
  /** Hay un cambio que aún no ha llegado a la bobinadora. */
  get changing() { return this.look(DELAY.winder) !== this.wanted; }

  set(what: LineSize, n: number) {
    const [min, max] = EXTRUSION_LIMITS[what], size = Math.min(max, Math.max(min, n));
    if (what === "lanes") this.lanes = size;
    else if (size !== this.wanted.layers) this.changes.push({ at: this.time, recipe: { ...this.wanted, layers: size } });
  }
  paint(colour: number) { if (colour !== this.wanted.colour) this.changes.push({ at: this.time, recipe: { ...this.wanted, colour } }); }

  private fresh(): Batch { return { ...this.look(DELAY.winder), id: this.next, lanes: this.lanes, size: 0 }; }

  step(dt: number) {
    this.time += dt;
    while (this.changes.length > 1 && this.changes[1].at <= this.time - DELAY.winder) this.changes.shift();
    this.store(dt);
    this.wind(dt);
  }

  private wind(dt: number) {
    const batch = this.winding, now = this.look(DELAY.winder), last = this.moving[this.moving.length - 1];
    const other = batch.layers !== now.layers || batch.colour !== now.colour || batch.lanes !== this.lanes;
    // Una bobina no mezcla recetas: al cambiar, se corta y empieza otra. Si apenas llevaba film, se desecha.
    if (other && batch.size < SCRAP) { this.winding = this.fresh(); return; }
    if (other || batch.size >= 1) {
      if (last && last.at < GAP) return;
      this.next += batch.lanes; this.reels += batch.lanes;
      this.moving.push({ batch, at: 0 });
      this.winding = this.fresh();
      return;
    }
    const part = Math.min(dt / WIND_TIME, 1 - batch.size);
    batch.size += part;
    this.metres += part * METRES;
    this.kg += part * KG * batch.layers;
  }

  private store(dt: number) {
    if (this.leaving !== null) {
      this.leaving += dt * 0.8;
      if (this.leaving >= 2) { this.leaving = null; this.pallet = []; this.pallets++; }
    }
    this.moving.forEach((m, i) => { m.at = Math.min(m.at + dt * 0.3, i ? this.moving[i - 1].at - GAP * 0.8 : 1); });
    if (this.moving[0]?.at >= 1 && this.leaving === null) {
      this.pallet.push(this.moving.shift()!.batch);
      if (this.pallet.length === PALLET) this.leaving = -1; // Un momento con el palé completo a la vista.
    }
  }

  /** Bobinas terminadas que se pueden rastrear, de la más reciente a la más antigua. */
  finished() { return [...this.pallet, ...this.moving.map((m) => m.batch)].sort((a, b) => b.id - a.id); }
}
