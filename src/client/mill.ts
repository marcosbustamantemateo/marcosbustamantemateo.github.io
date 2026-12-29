/** Una almazara sin dibujo: entregas, tolvas, líneas, depósitos y expedición, con la trazabilidad de cada depósito. */
export const LIMITS = { hoppers: [1, 4], lines: [1, 3], tanks: [2, 6] } as const;
export type Size = keyof typeof LIMITS;

export interface Load { id: number; variety: number; kg: number }
export interface Hopper { load: Load | null; level: number; taken: boolean }
export interface Press { hopper: number; tank: number; load: Load; work: number }
/** De qué entrega viene el aceite y por dónde ha pasado. */
export interface Source { load: number; hopper: number; line: number }
export interface Tank { variety: number; level: number; oil: number; sources: Source[]; filling: number; leaving: boolean }
/** Un camión llega (0 a 1), se queda (1 a 2) y se va (2 a 3). */
export interface Truck { at: number; stop: number; load: Load | null }

export const VARIETIES = 3, BATCHES = 4;
const BATCH_TIME = 5, YIELD = 0.21;

const emptyHopper = (): Hopper => ({ load: null, level: 0, taken: false });
const emptyTank = (): Tank => ({ variety: -1, level: 0, oil: 0, sources: [], filling: 0, leaving: false });
const resize = <T>(list: T[], n: number, make: () => T) => { while (list.length < n) list.push(make()); list.length = n; };

export class Mill {
  hoppers: Hopper[] = [];
  lines: (Press | null)[] = [];
  tanks: Tank[] = [];
  truck: Truck | null = null;
  tanker: Truck | null = null;
  received = 0; pressed = 0; oil = 0; shipped = 0;
  private next = 1;

  constructor(private random = Math.random) { this.set("hoppers", 3); this.set("lines", 2); this.set("tanks", 4); }

  size(what: Size) { return this[what].length; }

  /** Cambiar el tamaño no necesita nada especial: las reglas son las mismas con cualquier número. */
  set(what: Size, n: number) {
    const [min, max] = LIMITS[what], size = Math.min(max, Math.max(min, n));
    if (what === "hoppers") resize(this.hoppers, size, emptyHopper);
    else if (what === "tanks") resize(this.tanks, size, emptyTank);
    else resize(this.lines, size, () => null);
    // Lo que pasaba por algo que ya no está, se para.
    this.lines = this.lines.map((p) => (p && this.hoppers[p.hopper] && this.tanks[p.tank] ? p : null));
    this.hoppers.forEach((h, i) => { if (h.taken && !this.lines.some((p) => p?.hopper === i)) Object.assign(h, emptyHopper()); });
    this.tanks.forEach((t, i) => { t.filling = this.lines.filter((p) => p?.tank === i).length; });
    if (this.truck && !this.hoppers[this.truck.stop]) this.truck = null;
    if (this.tanker && !this.tanks[this.tanker.stop]) this.tanker = null;
  }

  private tankFor(variety: number) {
    const open = (t: Tank) => !t.leaving && t.sources.length < BATCHES;
    const same = this.tanks.findIndex((t) => open(t) && t.variety === variety);
    return same >= 0 ? same : this.tanks.findIndex((t) => open(t) && t.variety < 0);
  }

  step(dt: number) {
    this.receive(dt);
    const blocked = this.press(dt);
    this.ship(dt, blocked);
  }

  private receive(dt: number) {
    const { truck } = this;
    if (!truck) {
      const stop = this.hoppers.findIndex((h) => !h.load);
      if (stop < 0) return;
      const load = { id: this.next++, variety: Math.floor(this.random() * VARIETIES) % VARIETIES, kg: 6000 + Math.round(this.random() * 60) * 100 };
      this.truck = { at: 0, stop, load };
      return;
    }
    truck.at += dt * (truck.at < 1 ? 1.1 : truck.at < 2 ? 0.9 : 1.4);
    const hopper = this.hoppers[truck.stop];
    if (truck.at >= 1 && truck.load) {
      hopper.load = truck.load;
      hopper.level = Math.min(1, truck.at - 1);
      if (truck.at >= 2) { this.received += truck.load.kg; truck.load = null; hopper.level = 1; }
    }
    if (truck.at >= 3) this.truck = null;
  }

  /** Devuelve si hay aceituna esperando sin un depósito donde quepa su aceite. */
  private press(dt: number) {
    let blocked = false;
    this.lines.forEach((job, i) => {
      if (!job) {
        const ready = this.hoppers.map((h, n) => ({ h, n })).filter(({ h }) => h.load && h.level === 1 && !h.taken).sort((a, b) => a.h.load!.id - b.h.load!.id);
        for (const { h, n } of ready) {
          const load = h.load!, tank = this.tankFor(load.variety);
          if (tank < 0) { blocked = true; continue; }
          h.taken = true;
          const t = this.tanks[tank];
          t.variety = load.variety; t.filling++; t.sources.push({ load: load.id, hopper: n, line: i });
          this.lines[i] = { hopper: n, tank, load, work: 0 };
          return;
        }
        return;
      }
      const part = Math.min(dt / BATCH_TIME, 1 - job.work), hopper = this.hoppers[job.hopper], tank = this.tanks[job.tank];
      job.work += part;
      hopper.level = 1 - job.work;
      const oil = job.load.kg * YIELD * part;
      tank.level += part / BATCHES; tank.oil += oil;
      this.pressed += job.load.kg * part; this.oil += oil;
      if (job.work < 1 - 1e-9) return;
      Object.assign(hopper, emptyHopper());
      tank.filling--;
      this.lines[i] = null;
    });
    return blocked;
  }

  private ship(dt: number, blocked: boolean) {
    const { tanker } = this;
    if (!tanker) {
      const idle = this.tanks.map((t, n) => ({ t, n })).filter(({ t }) => t.oil > 0 && !t.filling).sort((a, b) => b.t.level - a.t.level)[0];
      if (!idle || (idle.t.sources.length < BATCHES && !blocked)) return;
      idle.t.leaving = true;
      this.tanker = { at: 0, stop: idle.n, load: null };
      return;
    }
    tanker.at += dt * (tanker.at < 1 ? 0.8 : tanker.at < 2 ? 0.45 : 0.9);
    const tank = this.tanks[tanker.stop];
    if (tanker.at >= 1 && tank.leaving) {
      tank.level = Math.min(tank.level, Math.max(0, 2 - tanker.at));
      if (tanker.at >= 2) { this.shipped++; Object.assign(tank, emptyTank()); }
    }
    if (tanker.at >= 3) this.tanker = null;
  }

  /** El siguiente depósito con aceite después de este, o -1 si ya no quedan. */
  nextWithOil(after: number) { return this.tanks.findIndex((t, i) => i > after && t.oil > 0 && !t.leaving); }

  /** Del depósito hacia atrás: entregas, tolvas y líneas de las que viene su aceite. */
  trace(tank: number) {
    const sources = this.tanks[tank]?.sources ?? [];
    const unique = (list: number[]) => [...new Set(list)].sort((a, b) => a - b);
    return { tank, sources: [...sources], loads: unique(sources.map((s) => s.load)), hoppers: unique(sources.map((s) => s.hopper)), lines: unique(sources.map((s) => s.line)) };
  }
}
