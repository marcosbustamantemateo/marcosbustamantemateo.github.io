/** La línea de producción, sin dibujo: piezas, máquinas, averías y su OEE. */
export const STATIONS = ["press", "robot", "paint", "quality", "pack"] as const;
export type StationId = (typeof STATIONS)[number];

export interface Part { id: number; x: number; y: number; z: number; color: number; pressed: boolean; capped: boolean; painted: boolean; checked: boolean; bad: boolean; leaving: number }
export interface Station { id: StationId; x: number; time: number; work: number; part: Part | null; broken: boolean }

export const START = -8.4, END = 6.1, GAP = 1.55, CRATE = 8;
const SPEED = 1.35;
const WINDOW = 30;

export class Line {
  parts: Part[] = [];
  stations: Station[] = STATIONS.map((id, i) => ({ id, x: [-5, -2, 1.1, 4.1, END][i], time: [1.1, 1.3, 0.9, 0.9, 0.5][i], work: 0, part: null, broken: false }));
  packed: Part[] = [];
  /** Segundos desde que el palé lleno empezó a salir; 0 si no sale. */
  shipping = 0;
  moving = 0;
  made = 0;
  color = 0;
  /** Quien repara: dónde está y a qué máquina va. */
  worker = { x: 0, target: null as Station | null, work: 0, walking: false };
  onFixed: (s: Station) => void = () => {};
  private next = 1;
  private clock = 0;
  private log: { t: number; up: boolean; good?: boolean }[] = [];

  constructor(private random = Math.random) {}

  break(id: StationId) {
    const station = this.stations.find((s) => s.id === id)!;
    if (station.broken) return this.fix(station);
    station.broken = true;
  }

  private fix(station: Station) {
    station.broken = false;
    if (this.worker.target === station) { this.worker.target = null; this.worker.work = 0; }
    this.onFixed(station);
  }

  step(dt: number) {
    this.clock += dt;
    this.moveWorker(dt);
    this.ship(dt);

    const last = this.parts[this.parts.length - 1];
    if (!last || last.x > START + GAP) this.parts.push({ id: this.next++, x: START, y: 0, z: 0, color: 0, pressed: false, capped: false, painted: false, checked: false, bad: false, leaving: 0 });

    let moved = 0;
    this.parts.forEach((part, i) => {
      if (part.leaving) { // Rechazada: cae al cajón rojo.
        part.leaving += dt;
        part.y = Math.min(1.75, part.leaving * 2.4);
        part.z = part.y > 1.1 ? Math.max(-0.75, -(part.y - 1.1) * 1.3) : 0;
        return;
      }
      const ahead = this.parts.slice(0, i).reverse().find((p) => !p.leaving);
      const station = this.stations.find((s) => s.part === part);
      if (station) { this.process(station, part, dt); return; }
      let limit = ahead ? ahead.x - GAP : Infinity;
      const stop = this.stations.find((s) => s.x > part.x - 1e-6 && !this.done(s.id, part));
      if (stop) limit = Math.min(limit, stop.x);
      const x = Math.min(part.x + SPEED * dt, Math.max(limit, part.x));
      if (x > part.x + 1e-6) moved++;
      part.x = x;
      if (stop && part.x >= stop.x - 1e-6 && !stop.part) { stop.part = part; stop.work = 0; }
    });
    this.parts = this.parts.filter((p) => p.leaving < 1.6 && !this.packed.includes(p));
    if (moved) this.moving += SPEED * dt;

    this.log.push({ t: this.clock, up: !this.stations.some((s) => s.broken) });
    while (this.log[0].t < this.clock - WINDOW) this.log.shift();
  }

  private done(id: StationId, p: Part) {
    return { press: p.pressed, robot: p.capped, paint: p.painted, quality: p.checked, pack: false }[id];
  }

  private process(station: Station, part: Part, dt: number) {
    if (station.broken || (station.id === "pack" && this.shipping)) return;
    station.work += dt / station.time;
    if (station.id === "press" && station.work > 0.5) part.pressed = true;
    if (station.id === "robot" && station.work > 0.55) part.capped = true;
    if (station.id === "paint" && station.work > 0.5) { part.painted = true; part.color = this.color; }
    if (station.work < 1) return;
    station.part = null;
    station.work = 0;
    if (station.id === "quality") {
      part.checked = true;
      part.bad = this.random() < 0.05;
      if (part.bad) part.leaving = 0.001;
      this.log.push({ t: this.clock, up: true, good: !part.bad });
    }
    if (station.id === "pack") {
      this.packed.push(part);
      this.made++;
      if (this.packed.length === CRATE) this.shipping = 0.001;
    }
  }

  private ship(dt: number) {
    if (!this.shipping) return;
    this.shipping += dt;
    if (this.shipping > 1.1) this.packed = [];
    if (this.shipping > 2) this.shipping = 0;
  }

  private moveWorker(dt: number) {
    const w = this.worker;
    w.target ??= this.stations.find((s) => s.broken) ?? null;
    w.walking = false;
    if (!w.target) return;
    const distance = w.target.x - 0.2 - w.x;
    if (Math.abs(distance) > 0.05) {
      w.x += Math.sign(distance) * Math.min(Math.abs(distance), 3 * dt);
      w.walking = true;
    } else if ((w.work += dt) > 2.2) this.fix(w.target);
  }

  /** Disponibilidad x rendimiento x calidad de los últimos segundos, como en una planta. */
  get oee() {
    const ticks = this.log.filter((e) => e.good === undefined), checks = this.log.filter((e) => e.good !== undefined);
    if (!ticks.length) return 1;
    const available = ticks.filter((e) => e.up).length / ticks.length;
    const seconds = Math.max(1, this.clock - this.log[0].t);
    const ideal = (seconds * available) / 2.45; // Una pieza cada 2,45 s es el ritmo de la máquina más lenta.
    const performance = ideal ? Math.min(1, checks.length / ideal) : 0;
    const quality = checks.length ? checks.filter((e) => e.good).length / checks.length : 1;
    return available * performance * quality;
  }
}
