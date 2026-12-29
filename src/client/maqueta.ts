import { clamp, scrub, still } from "./motion";
import { Scene, type Vec } from "./solids";

export const INK = "#171437", WHITE = "#ffffff", STEEL = "#c9cfe6", RED = "#ff4d3d", BLUE = "#2b59ff", YELLOW = "#ffc21a", MINT = "#17c98b", BELT = "#3a3768";

const bounce = (t: number) => (t >= 1 ? 1 : 1 - Math.cos(t * 9) * Math.exp(-t * 5.2));
export const spread = (i: number, n: number, gap: number) => (i - (n - 1) / 2) * gap;
/** "1, 2 y 3". */
export const list = (items: number[], and: string) => items.length < 2 ? String(items[0] ?? "") : `${items.slice(0, -1).join(", ")} ${and} ${items[items.length - 1]}`;

interface Options {
  /** Los puntos que tienen que caber en el lienzo. */
  corners: Vec[];
  /** Giro de la cámara en pantallas anchas y estrechas. */
  yaw: [wide: number, small: number];
  /** Lo que se puede girar arrastrando. */
  range: [number, number];
  paint: () => void;
  step: (dt: number) => void;
  /** Contadores: el texto de cada [data-count-of]. */
  report: () => Record<string, string>;
  /** Dónde se ha tocado, en píxeles del lienzo. */
  tap: (x: number, y: number) => void;
  /** Si lo que hay debajo del puntero se puede tocar. */
  hot: (x: number, y: number) => boolean;
}

/**
 * Lo común de las maquetas de la sección de proyectos: cámara, bucle, contadores, giro y mandos.
 * Las zonas caen en su sitio al bajar la página y se levantan al subir.
 */
export class Maqueta {
  readonly scene: Scene;
  age = 0; unit = 1; built = still ? 1 : 0;
  /** Mientras se rastrea algo, la planta espera. */
  waiting = false;
  private width = 0; private height = 0; private ratio = 1; private small = false;
  private through = 0.5; private dragged = 0; private frame = 0; private before = 0; private visible = false;
  private counters: [string, HTMLElement][];

  constructor(root: HTMLElement, private canvas: HTMLCanvasElement, readonly ctx: CanvasRenderingContext2D, private options: Options) {
    this.scene = new Scene(ctx, { yaw: 0, pitch: 0, scale: 1, cx: 0, cy: 0 });
    this.counters = [...root.querySelectorAll<HTMLElement>("[data-count-of]")].map((el) => [el.dataset.countOf!, el]);
  }

  /** Se llama cuando todo lo que dibuja la maqueta ya existe. */
  start() {
    const { canvas } = this;
    this.pointer();
    if (!still) scrub(canvas, (box, vh) => {
      this.built = clamp((vh * 0.95 - box.top) / (vh * 0.62));
      this.through = clamp((vh - box.top) / (vh + box.height));
    });
    new ResizeObserver(() => this.resize()).observe(canvas);
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; this.before = 0; this.loop(); }).observe(canvas);
    document.addEventListener("visibilitychange", () => { this.before = 0; this.loop(); });
    this.resize(); this.report();
  }

  // ---- Dibujo ----

  /** Cuánto le falta a cada zona para estar en el suelo. */
  drop(zone: number, bump = 0) { return (1 - bounce(clamp(this.built * 2.1 - zone * 0.34))) * 8 + Math.abs(Math.sin(bump * Math.PI)) * 0.5; }
  settled(zone: number) { return clamp((this.built * 2.1 - zone * 0.34 - 0.75) / 0.25); }
  box(min: Vec, max: Vec, color: string, dz = 0) { this.scene.box([min[0], min[1], min[2] + dz], [max[0], max[1], max[2] + dz], color); }
  flat(x0: number, y0: number, x1: number, y1: number, fill: string) { this.scene.polygon([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], fill, null); }

  /** Pinta sobre un plano que mira hacia delante, con 100 unidades por cada una de la maqueta y el origen en (x, y, z). */
  face(x: number, y: number, z: number, paint: (g: CanvasRenderingContext2D) => void) {
    const { scene, ctx } = this, [ox, oy] = scene.at([x, y, z]), [ax, ay] = scene.at([x + 1, y, z]), [bx, by] = scene.at([x, y, z - 1]);
    ctx.save();
    ctx.transform((ax - ox) / 100, (ay - oy) / 100, (bx - ox) / 100, (by - oy) / 100, ox, oy);
    paint(ctx);
    ctx.restore();
  }

  /** Número pintado en la cara delantera de una caja. */
  sign(text: string, x: number, y: number, z: number, size: number) {
    this.scene.add([x - size / 2, y, z - size / 2], [x + size / 2, y + 0.01, z + size / 2], () => this.face(x, y, z, (g) => {
      g.fillStyle = INK; g.font = `800 ${size * 100}px Archivo, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(text, 0, 4);
    }));
  }

  /** Puntos que recorren un camino, uno detrás de otro. */
  stream(path: Vec[], color: string, size: number, zone: number) {
    const lengths = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1], p[2] - path[i][2]));
    const total = lengths.reduce((a, b) => a + b, 0);
    this.scene.alpha = this.settled(zone);
    for (let d = (this.age * 2.4) % 0.75; d < total; d += 0.75) {
      let rest = d, k = 0;
      while (rest > lengths[k]) rest -= lengths[k++];
      const f = rest / (lengths[k] || 1), [a, b] = [path[k], path[k + 1]];
      this.scene.ball(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, size, color);
    }
    this.scene.alpha = 1;
  }

  draw() {
    const { scene, ctx, width, height, ratio, small, options: { corners, yaw: turns, paint } } = this;
    // En vertical, la planta se aleja en diagonal para aprovechar el alto.
    const yaw = turns[small ? 1 : 0] + this.dragged + (this.through - 0.5) * 0.35, pitch = small ? 0.66 : 0.6;
    // Se mide lo que ocupa y se ajusta al lienzo.
    scene.begin({ yaw, pitch, scale: 1, cx: 0, cy: 0 });
    const spots = corners.map((p) => scene.at(p)), [xs, ys] = [spots.map((p) => p[0]), spots.map((p) => p[1])];
    const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const unit = this.unit = Math.min((width - 16) / (r - l), (height - 16) / (b - t));
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    scene.begin({ yaw, pitch, scale: unit, cx: width / 2 - ((l + r) / 2) * unit, cy: height / 2 - ((t + b) / 2) * unit });
    paint();
    scene.end();
  }

  // ---- Contadores y mandos ----

  report() {
    const values = this.options.report();
    for (const [id, el] of this.counters) if (el.textContent !== values[id]) el.textContent = values[id];
  }

  /** Tras un cambio, si no hay animación, se avanza un rato y se vuelve a dibujar. */
  refresh(seconds = 0) {
    if (!still) return;
    for (let i = 0; i < seconds * 30; i++) this.options.step(1 / 30);
    this.report(); this.draw();
  }

  /** Botones de quitar y añadir. */
  stepper(group: HTMLElement, [min, max]: readonly [number, number], size: () => number, set: (n: number) => void) {
    const [less, more] = group.querySelectorAll("button"), value = group.querySelector("output")!;
    const sync = () => {
      const n = size();
      value.textContent = String(n);
      // Sigue recibiendo el foco: así no se pierde al llegar al límite.
      less.setAttribute("aria-disabled", String(n <= min)); more.setAttribute("aria-disabled", String(n >= max));
    };
    const change = (by: number) => {
      const n = clamp(size() + by, min, max);
      if (n === size()) return;
      set(n); sync(); this.refresh(10);
    };
    less.addEventListener("click", () => change(-1));
    more.addEventListener("click", () => change(1));
    sync();
  }

  /** Tocar rastrea; arrastrar gira la planta. */
  private pointer() {
    const { canvas, options } = this;
    const spot = (e: PointerEvent) => { const box = canvas.getBoundingClientRect(); return [e.clientX - box.left, e.clientY - box.top] as const; };
    let grab: { x: number; from: number; moved: boolean } | null = null;
    canvas.addEventListener("pointerdown", (e) => { grab = { x: e.clientX, from: this.dragged, moved: false }; });
    addEventListener("pointermove", (e) => {
      if (!grab) { if (e.target === canvas) canvas.style.cursor = options.hot(...spot(e)) ? "pointer" : "grab"; return; }
      const dx = e.clientX - grab.x;
      if (Math.abs(dx) > 6) grab.moved = true;
      if (grab.moved) { this.dragged = clamp(grab.from + dx / 420, ...options.range); if (still) this.draw(); }
    }, { passive: true });
    addEventListener("pointerup", (e) => {
      if (grab && !grab.moved && e.target === canvas) options.tap(...spot(e));
      grab = null;
    });
    addEventListener("pointercancel", () => { grab = null; });
  }

  // ---- Bucle ----

  private tick(now: number) {
    this.frame = 0;
    const dt = Math.min(0.05, (now - this.before) / 1000 || 0.016);
    this.before = now; this.age += dt;
    if (!this.waiting && this.built > 0.75) this.options.step(dt);
    this.draw();
    if ((this.age * 4) % 1 < dt * 4) this.report();
    this.loop();
  }
  private loop() { if (!this.frame && this.visible && !still && !document.hidden) this.frame = requestAnimationFrame((now) => this.tick(now)); }
  private resize() {
    const box = this.canvas.getBoundingClientRect();
    this.ratio = Math.min(devicePixelRatio || 1, 2);
    this.width = box.width; this.height = box.height; this.small = box.width < 760;
    this.canvas.width = Math.round(box.width * this.ratio); this.canvas.height = Math.round(box.height * this.ratio);
    this.draw();
  }
}

/** Baja a cero lo que queda de cada rebote. */
export function settle(bumps: Record<string, number>, dt: number) { for (const key of Object.keys(bumps)) bumps[key] = Math.max(0, bumps[key] - dt * 2.5); }
