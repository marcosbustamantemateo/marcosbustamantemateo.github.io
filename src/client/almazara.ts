import { Mill, LIMITS, type Size } from "./mill";
import { clamp, scrub, still } from "./motion";
import { Scene, type Vec } from "./solids";

const INK = "#171437", WHITE = "#ffffff", STEEL = "#c9cfe6", RED = "#ff4d3d", BLUE = "#2b59ff", YELLOW = "#ffc21a", MINT = "#17c98b", BELT = "#3a3768", PALE = "#dfe5c0", OIL = "#ffb700";
/** Aceituna picual, hojiblanca y arbequina. */
const OLIVES = ["#6f9a1c", "#6a3f8f", "#c2553a"];
const ROAD_IN = -10.6, HOPPER = -7.7, COLLECTOR = -5.3, OIL_PIPE = 3.9, TANKS = 5.7, ROAD_OUT = 10.9, SIDE = 4.7;

/** Largo de las carreteras, a cada lado, y los puntos que tienen que caber. */
const ROAD = 5.6;
const CORNERS: Vec[] = [-1, 1].flatMap((side): Vec[] => [[ROAD_IN - 1.2, side * ROAD, 0], [ROAD_OUT + 1.2, side * ROAD, 0], [ROAD_OUT - 1.2, side * ROAD, 2], [TANKS + 3.4, side * 3.7, 3]]);

const bounce = (t: number) => (t >= 1 ? 1 : 1 - Math.cos(t * 9) * Math.exp(-t * 5.2));
const spread = (i: number, n: number, gap: number) => (i - (n - 1) / 2) * gap;
const list = (items: number[], and: string) => items.length < 2 ? String(items[0] ?? "") : `${items.slice(0, -1).join(", ")} ${and} ${items[items.length - 1]}`;

interface Texts { ready: string; tank: string; parts: [one: string, many: string][]; empty: string; and: string; varieties: string[]; locale: string }

/** La maqueta de la sección de proyectos. Las cuatro zonas caen en su sitio al bajar y se levantan al subir. */
export function setupMill(root: HTMLElement) {
  const canvas = root.querySelector("canvas")!, ctx = canvas.getContext("2d");
  if (!ctx) return;
  const texts = JSON.parse(root.dataset.mill!) as Texts;
  const mill = new Mill();
  for (let i = 0; i < 30 * 70; i++) mill.step(1 / 30); // Al llegar, ya lleva un rato trabajando.
  const scene = new Scene(ctx, { yaw: 0, pitch: 0, scale: 1, cx: 0, cy: 0 });
  let width = 0, height = 0, ratio = 1, unit = 1, small = false;
  let built = still ? 1 : 0, through = 0.5, dragged = 0, age = 0, frame = 0, before = 0, visible = false;
  let traced: ReturnType<Mill["trace"]> | null = null;
  const bumps = { hoppers: 0, lines: 0, tanks: 0 };

  const hopperY = (i: number) => spread(i, mill.size("hoppers"), 2.35);
  const lineY = (i: number) => spread(i, mill.size("lines"), 3);
  const tankAt = (i: number): [number, number] => {
    const rows = Math.ceil(mill.size("tanks") / 2);
    return [TANKS + (i % 2) * 2.35, spread(Math.floor(i / 2), rows, 2.6)];
  };

  // ---- Dibujo ----

  /** Cuánto le falta a cada zona para estar en el suelo. */
  const drop = (zone: number, bump = 0) => (1 - bounce(clamp(built * 2.1 - zone * 0.34))) * 8 + Math.abs(Math.sin(bump * Math.PI)) * 0.5;
  const settled = (zone: number) => clamp((built * 2.1 - zone * 0.34 - 0.75) / 0.25);
  /** Al rastrear un depósito, lo demás pierde el color. */
  const tone = (color: string, on: boolean) => (!traced || on ? color : PALE);
  const box = (min: Vec, max: Vec, color: string, dz = 0) => scene.box([min[0], min[1], min[2] + dz], [max[0], max[1], max[2] + dz], color);

  /** Número pintado en la cara delantera de una caja. */
  function sign(text: string, x: number, y: number, z: number, size: number) {
    scene.add([x - size / 2, y, z - size / 2], [x + size / 2, y + 0.01, z + size / 2], () => {
      const [ox, oy] = scene.at([x, y, z]), [ax, ay] = scene.at([x + 1, y, z]), [bx, by] = scene.at([x, y, z - 1]), g = ctx!;
      g.save();
      g.transform((ax - ox) / 100, (ay - oy) / 100, (bx - ox) / 100, (by - oy) / 100, ox, oy);
      g.fillStyle = INK; g.font = `800 ${size * 100}px Archivo, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(text, 0, 4);
      g.restore();
    });
  }

  function floor() {
    const flat = (x0: number, y0: number, x1: number, y1: number, fill: string) => scene.polygon([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], fill, null);
    const zones: [number, number][] = [[-9.2, -6.3], [-6.1, 3.3], [3.5, 9.4]];
    ctx!.globalAlpha = clamp(built * 4);
    for (const [a, b] of zones) flat(a, -SIDE, b, SIDE, "#dbe67c");
    for (const x of [ROAD_IN, ROAD_OUT]) {
      flat(x - 1.15, -ROAD, x + 1.15, ROAD, BELT);
      for (let y = 0.3 - ROAD; y < ROAD - 0.8; y += 1.5) flat(x - 0.06, y, x + 0.06, y + 0.8, "#8f8bc4");
    }
    ctx!.globalAlpha = 1;
  }

  /** Puntos que recorren un camino, uno detrás de otro. */
  function stream(path: Vec[], color: string, size: number, zone: number) {
    const lengths = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1], p[2] - path[i][2]));
    const total = lengths.reduce((a, b) => a + b, 0);
    scene.alpha = settled(zone);
    for (let d = (age * 2.4) % 0.75; d < total; d += 0.75) {
      let rest = d, k = 0;
      while (rest > lengths[k]) rest -= lengths[k++];
      const f = rest / (lengths[k] || 1), [a, b] = [path[k], path[k + 1]];
      scene.ball(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, size, color);
    }
    scene.alpha = 1;
  }

  const olivePath = (h: number, l: number): Vec[] => [[HOPPER + 1, hopperY(h), 0.72], [COLLECTOR, hopperY(h), 0.72], [COLLECTOR, lineY(l), 0.72], [-3.7, lineY(l), 0.72]];
  const oilPath = (l: number, t: number): Vec[] => {
    const [x, y] = tankAt(t);
    return [[3.2, lineY(l), 0.55], [OIL_PIPE, lineY(l), 0.55], [OIL_PIPE, y - 1.3, 0.55], [x - (t % 2 ? 1.17 : 1), y - 1.3, 0.55]];
  };

  function yard() {
    const dz = drop(0, bumps.hoppers);
    mill.hoppers.forEach((hopper, i) => {
      const y = hopperY(i), on = !!traced?.hoppers.includes(i);
      box([HOPPER - 0.95, y - 0.95, 0], [HOPPER + 0.95, y + 0.95, 0.95], tone(YELLOW, on), dz);
      box([HOPPER - 0.95, y - 0.95, 0.95], [HOPPER + 0.95, y + 0.95, 1.15], tone(WHITE, on), dz);
      if (hopper.load && hopper.level > 0.02) box([HOPPER - 0.72, y - 0.72, 1.15], [HOPPER + 0.72, y + 0.72, 1.15 + hopper.level * 0.75], tone(OLIVES[hopper.load.variety], on), dz);
      sign(String(i + 1), HOPPER, y + 0.952, 0.48 + dz, 0.78);
      box([HOPPER + 0.95, y - 0.25, 0.4], [COLLECTOR - 0.35, y + 0.25, 0.55], BELT, dz);
    });
    const ends = [...mill.hoppers.map((_, i) => hopperY(i)), ...mill.lines.map((_, i) => lineY(i))];
    box([COLLECTOR - 0.35, Math.min(...ends) - 0.35, 0.4], [COLLECTOR + 0.35, Math.max(...ends) + 0.35, 0.55], BELT, dz);
    truckIn();
  }

  /** Posición de un camión en su carretera y lo que se ve de él al entrar y al salir. */
  function drive(at: number, stop: number) {
    const ease = (t: number) => 1 - (1 - t) ** 2, y = at < 1 ? -ROAD + ease(at) * (stop + ROAD) : at < 2 ? stop : stop + (at - 2) ** 2 * (ROAD - stop);
    return { y, alpha: clamp(at < 1 ? at * 5 : (3 - at) * 4) };
  }

  function truckIn() {
    const { truck } = mill;
    if (!truck) return;
    const stop = hopperY(truck.stop), { y, alpha } = drive(truck.at, stop), x = ROAD_IN;
    scene.alpha = traced ? 0 : alpha * settled(0);
    box([x - 0.7, y - 1.5, 0.3], [x + 0.7, y + 0.75, 0.95], BLUE);
    box([x - 0.65, y + 0.85, 0.3], [x + 0.65, y + 1.65, 1.6], RED);
    if (truck.load) {
      const left = truck.at < 1 ? 1 : 2 - truck.at;
      if (left > 0.05) box([x - 0.55, y - 1.35, 0.95], [x + 0.55, y + 0.6, 0.95 + left * 0.55], OLIVES[truck.load.variety]);
      if (truck.at > 1) for (let i = 0; i < 6; i++) {
        const t = (truck.at * 2.6 + i / 6) % 1;
        scene.ball(x + 0.6 + t * (HOPPER - x - 0.6), y - 0.3 + (i % 3) * 0.25, 1.3 + Math.sin(t * Math.PI) * 1.2 + t * 0.5, 0.17, OLIVES[truck.load.variety]);
      }
    }
    scene.alpha = 1;
  }

  function pressing() {
    const dz = drop(1, bumps.lines);
    mill.lines.forEach((job, i) => {
      const y = lineY(i), on = !!traced?.lines.includes(i), busy = !!job && !traced, shake = busy ? Math.sin(age * 40 + i) * 0.03 : 0;
      box([COLLECTOR + 0.35, y - 0.25, 0.4], [-3.75, y + 0.25, 0.55], BELT, dz);
      // Molino.
      box([-3.7, y - 0.7, 0], [-2.3, y + 0.7, 1.2 + shake], tone(RED, on), dz);
      box([-3.45, y - 0.45, 1.2 + shake], [-2.55, y + 0.45, 1.65 + shake], tone(WHITE, on), dz);
      sign(String(i + 1), -3, y + 0.702, 0.6 + dz, 0.78);
      box([-2.3, y - 0.15, 0.5], [-1.8, y + 0.15, 0.8], STEEL, dz);
      // Batidora: la pasta se ve por arriba y las palas giran.
      box([-1.8, y - 0.65, 0.2], [0.5, y + 0.65, 1.05], tone(BLUE, on), dz);
      scene.add([-1.7, y - 0.55, 1.05 + dz], [0.4, y + 0.55, 1.06 + dz], () => {
        const z = 1.055 + dz, flat = (a: Vec, b: Vec, c: Vec, d: Vec, fill: string) => scene.polygon([a, b, c, d], fill);
        flat([-1.6, y - 0.45, z], [0.3, y - 0.45, z], [0.3, y + 0.45, z], [-1.6, y + 0.45, z], job && !traced ? OLIVES[job.load.variety] : on && traced ? OLIVES[mill.tanks[traced.tank].variety] ?? INK : INK);
        for (const x of [-1.1, -0.65, -0.2]) {
          const turn = busy ? Math.sin(age * 5 + x * 3) * 0.35 : 0.2;
          flat([x - 0.06 + turn * 0.4, y - 0.38, z], [x + 0.06 + turn * 0.4, y - 0.38, z], [x + 0.06 - turn * 0.4, y + 0.38, z], [x - 0.06 - turn * 0.4, y + 0.38, z], STEEL);
        }
      });
      box([0.5, y - 0.15, 0.5], [0.95, y + 0.15, 0.8], STEEL, dz);
      // Decánter: separa el aceite.
      for (const x of [1.15, 2.45]) box([x, y - 0.4, 0], [x + 0.25, y + 0.4, 0.35], INK, dz);
      box([0.95, y - 0.5, 0.35], [2.55, y + 0.5, 1.15 + shake], tone(WHITE, on), dz);
      box([2.55, y - 0.4, 0.35], [3.1, y + 0.4, 1], tone(YELLOW, on), dz);
      scene.cylinder(1.35, y, 1.15 + shake + dz, 0.13, 0.26, job ? MINT : STEEL);
    });
  }

  function cellar() {
    const dz = drop(2, bumps.tanks), rows = mill.tanks.map((_, i) => tankAt(i)[1] - 1.3), ends = [...rows, ...mill.lines.map((_, i) => lineY(i))];
    mill.lines.forEach((_, i) => box([3.1, lineY(i) - 0.09, 0.2], [OIL_PIPE - 0.1, lineY(i) + 0.09, 0.38], INK, dz));
    box([OIL_PIPE - 0.1, Math.min(...ends) - 0.1, 0.2], [OIL_PIPE + 0.1, Math.max(...ends) + 0.1, 0.38], INK, dz);
    for (const y of new Set(rows)) box([OIL_PIPE + 0.1, y - 0.09, 0.2], [TANKS + (mill.size("tanks") > 1 ? 2.35 : 0), y + 0.09, 0.38], INK, dz);
    mill.tanks.forEach((tank, i) => {
      const [x, y] = tankAt(i), on = traced?.tank === i;
      scene.cylinder(x, y, dz, 1, 2.7, tone(STEEL, on), (px, py, r, h) => {
        const g = ctx!, w = r * 0.5, top = py - h * 0.86, tall = h * 0.72, level = clamp(tank.level);
        g.lineWidth = scene.line; g.strokeStyle = INK;
        g.fillStyle = on || !traced ? WHITE : PALE; g.fillRect(px - w, top, w * 2, tall);
        if (level > 0) { g.fillStyle = on || !traced ? OIL : "#d3d9a8"; g.fillRect(px - w, top + tall * (1 - level), w * 2, tall * level); }
        g.strokeRect(px - w, top, w * 2, tall);
        if (tank.variety >= 0) { g.beginPath(); g.arc(px, top, r * 0.24, 0, 7); g.fillStyle = tone(OLIVES[tank.variety], on); g.fill(); g.stroke(); }
        g.fillStyle = INK; g.font = `800 ${r * 0.62}px Archivo, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText(String(i + 1), px, top + tall * 0.6);
      });
      if (tank.leaving && mill.tanker && mill.tanker.at > 1 && mill.tanker.at < 2) scene.cylinder(x, y, 2.7 + dz, 0.2, 0.3, MINT);
    });
  }

  function shipping() {
    const dz = drop(3);
    // Báscula de salida.
    box([ROAD_OUT - 1.9, -SIDE + 0.2, 0], [ROAD_OUT - 1.3, -SIDE + 0.8, 1.9], WHITE, dz);
    box([ROAD_OUT - 2, -SIDE + 0.1, 1.9], [ROAD_OUT - 1.2, -SIDE + 0.9, 2.15], RED, dz);
    const { tanker } = mill;
    if (!tanker) return;
    const { y, alpha } = drive(tanker.at, 0), x = ROAD_OUT, full = clamp(tanker.at - 1);
    scene.alpha = traced ? 0 : alpha * settled(3);
    box([x - 0.65, y - 2, 0.3], [x + 0.65, y + 0.9, 0.5], INK);
    box([x - 0.6, y - 1.95, 0.5], [x + 0.6, y + 0.85, 1.5], WHITE);
    if (full > 0.03) box([x - 0.35, y - 1.7, 1.5], [x + 0.35, y - 1.7 + full * 2.3, 1.68], OIL);
    box([x - 0.6, y + 1, 0.3], [x + 0.6, y + 1.8, 1.6], MINT);
    if (tanker.at > 1 && tanker.at < 2) {
      const [tx, ty] = tankAt(tanker.stop);
      for (let i = 0; i < 9; i++) {
        const t = (age * 0.8 + i / 9) % 1;
        scene.ball(tx + (x - tx) * t, ty + (y - 0.5 - ty) * t, 3 + Math.sin(t * Math.PI) * 1.3 - t * 1.2, 0.15, OIL);
      }
    }
    scene.alpha = 1;
  }

  function flows() {
    if (traced) {
      const variety = OLIVES[mill.tanks[traced.tank].variety] ?? OLIVES[0], done = new Set<string>();
      for (const s of traced.sources) {
        const way = `${s.hopper}-${s.line}`;
        if (done.has(way) || !mill.hoppers[s.hopper]) continue;
        done.add(way);
        stream(olivePath(s.hopper, s.line), variety, 0.17, 1);
      }
      for (const line of traced.lines) stream(oilPath(line, traced.tank), OIL, 0.15, 2);
      return;
    }
    mill.lines.forEach((job, i) => {
      if (!job) return;
      if (job.work < 0.92) stream(olivePath(job.hopper, i), OLIVES[job.load.variety], 0.17, 1);
      if (job.work > 0.08) stream(oilPath(i, job.tank), OIL, 0.15, 2);
    });
  }

  function draw() {
    // En vertical, la almazara se aleja en diagonal para aprovechar el alto.
    const yaw = (small ? 1.28 : 0.44) + dragged + (through - 0.5) * 0.35, pitch = small ? 0.66 : 0.6;
    // Se mide lo que ocupa y se ajusta al lienzo.
    scene.begin({ yaw, pitch, scale: 1, cx: 0, cy: 0 });
    const spots = CORNERS.map((p) => scene.at(p)), [xs, ys] = [spots.map((p) => p[0]), spots.map((p) => p[1])];
    const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    unit = Math.min((width - 16) / (r - l), (height - 16) / (b - t));
    ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx!.clearRect(0, 0, width, height);
    scene.begin({ yaw, pitch, scale: unit, cx: width / 2 - ((l + r) / 2) * unit, cy: height / 2 - ((t + b) / 2) * unit });
    floor(); yard(); pressing(); cellar(); shipping(); flows();
    scene.end();
  }

  // ---- Contadores y mandos ----

  const numbers = Object.fromEntries([...root.querySelectorAll<HTMLElement>("[data-count-of]")].map((el) => [el.dataset.countOf!, el]));
  const format = (n: number, digits = 0) => n.toLocaleString(texts.locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  function report() {
    const values: Record<string, string> = {
      received: `${format(mill.received / 1000)} t`, yield: `${format(mill.pressed ? (100 * mill.oil) / mill.pressed : 0, 1)} %`,
      oil: `${format(mill.oil / 1000, 1)} t`, shipped: format(mill.shipped),
    };
    for (const [id, el] of Object.entries(numbers)) if (el.textContent !== values[id]) el.textContent = values[id];
  }

  const status = root.querySelector<HTMLElement>(".mill-status span")!, find = root.querySelector<HTMLButtonElement>("[data-trace]")!;
  function show(tank: number) {
    traced = tank >= 0 ? mill.trace(tank) : null;
    find.setAttribute("aria-pressed", String(!!traced));
    status.parentElement!.classList.toggle("is-tracing", !!traced);
    status.textContent = !traced ? texts.ready : `${texts.tank} ${tank + 1}, ${texts.varieties[mill.tanks[tank].variety]}: ${
      [traced.loads, traced.hoppers.map((h) => h + 1), traced.lines.map((l) => l + 1)].map((ids, i) => `${texts.parts[i][ids.length > 1 ? 1 : 0]} ${list(ids, texts.and)}`).join(", ")}.`;
    if (still) draw();
  }
  // Cada pulsación pasa al siguiente depósito con aceite; después del último, la almazara sigue.
  find.addEventListener("click", () => {
    const next = mill.nextWithOil(traced?.tank ?? -1);
    if (next < 0 && !traced) status.textContent = texts.empty; else show(next);
  });

  for (const group of root.querySelectorAll<HTMLElement>("[data-size]")) {
    const what = group.dataset.size as Size, [less, more] = group.querySelectorAll("button"), value = group.querySelector("output")!;
    const sync = () => {
      const n = mill.size(what);
      value.textContent = String(n);
      // Sigue recibiendo el foco: así no se pierde al llegar al límite.
      less.setAttribute("aria-disabled", String(n <= LIMITS[what][0])); more.setAttribute("aria-disabled", String(n >= LIMITS[what][1]));
    };
    const change = (by: number) => {
      const n = mill.size(what);
      mill.set(what, n + by);
      if (mill.size(what) === n) return;
      bumps[what] = 1;
      if (traced) show(-1);
      sync();
      if (still) { for (let i = 0; i < 300; i++) mill.step(1 / 30); report(); draw(); }
    };
    less.addEventListener("click", () => change(-1));
    more.addEventListener("click", () => change(1));
    sync();
  }

  // Tocar un depósito lo rastrea; arrastrar gira la almazara.
  const tankUnder = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
    const near = mill.tanks.map((_, i) => { const [sx, sy] = scene.at([...tankAt(i), 1.4]); return { i, d: Math.hypot(sx - x, (sy - y) * 0.7) }; }).sort((a, b) => a.d - b.d)[0];
    return near.d < unit * 1.15 ? near.i : -1;
  };
  let grab: { x: number; from: number; moved: boolean } | null = null;
  canvas.addEventListener("pointerdown", (e) => { grab = { x: e.clientX, from: dragged, moved: false }; });
  addEventListener("pointermove", (e) => {
    if (!grab) { if (e.target === canvas) canvas.style.cursor = tankUnder(e) >= 0 ? "pointer" : "grab"; return; }
    const dx = e.clientX - grab.x;
    if (Math.abs(dx) > 6) grab.moved = true;
    if (grab.moved) { dragged = clamp(grab.from + dx / 420, -0.7, 0.5); if (still) draw(); }
  }, { passive: true });
  addEventListener("pointerup", (e) => {
    if (grab && !grab.moved && e.target === canvas) {
      const tank = tankUnder(e);
      show(tank >= 0 && tank !== traced?.tank && mill.tanks[tank].oil > 0 && !mill.tanks[tank].leaving ? tank : -1);
    }
    grab = null;
  });
  addEventListener("pointercancel", () => { grab = null; });

  // ---- Bucle ----

  function tick(now: number) {
    frame = 0;
    const dt = Math.min(0.05, (now - before) / 1000 || 0.016);
    before = now; age += dt;
    for (const key of Object.keys(bumps) as Size[]) bumps[key] = Math.max(0, bumps[key] - dt * 2.5);
    // Mientras se rastrea un depósito, la almazara espera.
    if (!traced && built > 0.75) mill.step(dt);
    draw();
    if ((age * 4) % 1 < dt * 4) report();
    loop();
  }
  const loop = () => { if (!frame && visible && !still && !document.hidden) frame = requestAnimationFrame(tick); };
  const resizeCanvas = () => {
    const box = canvas.getBoundingClientRect();
    ratio = Math.min(devicePixelRatio || 1, 2);
    width = box.width; height = box.height; small = width < 760;
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    draw();
  };
  if (!still) scrub(canvas, (box, vh) => {
    built = clamp((vh * 0.95 - box.top) / (vh * 0.62));
    through = clamp((vh - box.top) / (vh + box.height));
  });
  new ResizeObserver(resizeCanvas).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; before = 0; loop(); }).observe(canvas);
  document.addEventListener("visibilitychange", () => { before = 0; loop(); });
  resizeCanvas(); report();
}
