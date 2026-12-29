import { Mill, LIMITS, type Size } from "./mill";
import { BELT, BLUE, INK, MINT, Maqueta, RED, STEEL, WHITE, YELLOW, list, settle, spread } from "./maqueta";
import { clamp } from "./motion";
import type { Vec } from "./solids";

const PALE = "#dfe5c0", OIL = "#ffb700";
/** Aceituna picual, hojiblanca y arbequina. */
const OLIVES = ["#6f9a1c", "#6a3f8f", "#c2553a"];
const ROAD_IN = -10.6, HOPPER = -7.7, COLLECTOR = -5.3, OIL_PIPE = 3.9, TANKS = 5.7, ROAD_OUT = 10.9, SIDE = 4.7;

/** Largo de las carreteras, a cada lado, y los puntos que tienen que caber. */
const ROAD = 5.6;
const CORNERS: Vec[] = [-1, 1].flatMap((side): Vec[] => [[ROAD_IN - 1.2, side * ROAD, 0], [ROAD_OUT + 1.2, side * ROAD, 0], [ROAD_OUT - 1.2, side * ROAD, 2], [TANKS + 3.4, side * 3.7, 3]]);

interface Texts { ready: string; tank: string; parts: [one: string, many: string][]; empty: string; and: string; varieties: string[]; locale: string }

/** La maqueta de la sección de proyectos. Las cuatro zonas caen en su sitio al bajar y se levantan al subir. */
export function setupMill(root: HTMLElement) {
  const canvas = root.querySelector("canvas")!, ctx = canvas.getContext("2d");
  if (!ctx) return;
  const texts = JSON.parse(root.dataset.mill!) as Texts;
  const mill = new Mill();
  for (let i = 0; i < 30 * 70; i++) mill.step(1 / 30); // Al llegar, ya lleva un rato trabajando.
  let traced: ReturnType<Mill["trace"]> | null = null;
  const bumps = { hoppers: 0, lines: 0, tanks: 0 };

  const hopperY = (i: number) => spread(i, mill.size("hoppers"), 2.35);
  const lineY = (i: number) => spread(i, mill.size("lines"), 3);
  const tankAt = (i: number): [number, number] => {
    const rows = Math.ceil(mill.size("tanks") / 2);
    return [TANKS + (i % 2) * 2.35, spread(Math.floor(i / 2), rows, 2.6)];
  };

  // ---- Dibujo ----

  /** Al rastrear un depósito, lo demás pierde el color. */
  const tone = (color: string, on: boolean) => (!traced || on ? color : PALE);
  const m: Maqueta = new Maqueta(root, canvas, ctx, {
    corners: CORNERS, yaw: [0.44, 1.28], range: [-0.7, 0.5],
    paint: () => { floor(); yard(); pressing(); cellar(); shipping(); flows(); },
    step: (dt) => { mill.step(dt); settle(bumps, dt); if (status.textContent === texts.empty && mill.nextWithOil(-1) >= 0) show(-1); },
    report: () => ({
      received: `${format(mill.received / 1000)} t`, yield: `${format(mill.pressed ? (100 * mill.oil) / mill.pressed : 0, 1)} %`,
      oil: `${format(mill.oil / 1000, 1)} t`, shipped: format(mill.shipped),
    }),
    tap: (x, y) => { const tank = tankUnder(x, y); show(tank >= 0 && tank !== traced?.tank && mill.tanks[tank].oil > 0 && !mill.tanks[tank].leaving ? tank : -1); },
    hot: (x, y) => tankUnder(x, y) >= 0,
  });
  const { scene } = m, box = m.box.bind(m);

  function floor() {
    const zones: [number, number][] = [[-9.2, -6.3], [-6.1, 3.3], [3.5, 9.4]];
    ctx!.globalAlpha = clamp(m.built * 4);
    for (const [a, b] of zones) m.flat(a, -SIDE, b, SIDE, "#dbe67c");
    for (const x of [ROAD_IN, ROAD_OUT]) {
      m.flat(x - 1.15, -ROAD, x + 1.15, ROAD, BELT);
      for (let y = 0.3 - ROAD; y < ROAD - 0.8; y += 1.5) m.flat(x - 0.06, y, x + 0.06, y + 0.8, "#8f8bc4");
    }
    ctx!.globalAlpha = 1;
  }

  const olivePath = (h: number, l: number): Vec[] => [[HOPPER + 1, hopperY(h), 0.72], [COLLECTOR, hopperY(h), 0.72], [COLLECTOR, lineY(l), 0.72], [-3.7, lineY(l), 0.72]];
  const oilPath = (l: number, t: number): Vec[] => {
    const [x, y] = tankAt(t);
    return [[3.2, lineY(l), 0.55], [OIL_PIPE, lineY(l), 0.55], [OIL_PIPE, y - 1.3, 0.55], [x - (t % 2 ? 1.17 : 1), y - 1.3, 0.55]];
  };

  function yard() {
    const dz = m.drop(0, bumps.hoppers);
    mill.hoppers.forEach((hopper, i) => {
      const y = hopperY(i), on = !!traced?.hoppers.includes(i);
      box([HOPPER - 0.95, y - 0.95, 0], [HOPPER + 0.95, y + 0.95, 0.95], tone(YELLOW, on), dz);
      box([HOPPER - 0.95, y - 0.95, 0.95], [HOPPER + 0.95, y + 0.95, 1.15], tone(WHITE, on), dz);
      if (hopper.load && hopper.level > 0.02) box([HOPPER - 0.72, y - 0.72, 1.15], [HOPPER + 0.72, y + 0.72, 1.15 + hopper.level * 0.75], tone(OLIVES[hopper.load.variety], on), dz);
      m.sign(String(i + 1), HOPPER, y + 0.952, 0.48 + dz, 0.78);
      box([HOPPER + 0.95, y - 0.25, 0.4], [COLLECTOR - 0.35, y + 0.25, 0.55], BELT, dz);
    });
    const ends = [...mill.hoppers.map((_, i) => hopperY(i)), ...mill.lines.map((_, i) => lineY(i))];
    box([COLLECTOR - 0.35, Math.min(...ends) - 0.35, 0.4], [COLLECTOR + 0.35, Math.max(...ends) + 0.35, 0.55], BELT, dz);
    // Quiosco de los socios, a la entrada: comprueban ahí su entrega.
    box([HOPPER - 1.1, SIDE - 0.55, 0], [HOPPER - 0.2, SIDE + 0.05, 1.5], INK, dz);
    scene.add([HOPPER - 1.1, SIDE + 0.05, dz], [HOPPER - 0.2, SIDE + 0.06, 1.5 + dz], () => m.face(HOPPER - 0.65, SIDE + 0.055, 1.05 + dz, (g) => {
      g.fillStyle = MINT; g.fillRect(-35, -30, 70, 55);
      g.fillStyle = INK; g.fillRect(-24, -18, 48, 9); g.fillRect(-24, -2, 30, 9);
      g.fillStyle = WHITE; g.fillRect(-20, 42, 40, truckHere() ? 34 : 6);
    }));
    truckIn();
  }

  /** Mientras descarga un camión, el quiosco saca el justificante. */
  const truckHere = () => !!mill.truck && mill.truck.at >= 1 && mill.truck.at < 2.4;

  /** Posición de un camión en su carretera y lo que se ve de él al entrar y al salir. */
  function drive(at: number, stop: number) {
    const ease = (t: number) => 1 - (1 - t) ** 2, y = at < 1 ? -ROAD + ease(at) * (stop + ROAD) : at < 2 ? stop : stop + (at - 2) ** 2 * (ROAD - stop);
    return { y, alpha: clamp(at < 1 ? at * 5 : (3 - at) * 4) };
  }

  function truckIn() {
    const { truck } = mill;
    if (!truck) return;
    const stop = hopperY(truck.stop), { y, alpha } = drive(truck.at, stop), x = ROAD_IN;
    scene.alpha = traced ? 0 : alpha * m.settled(0);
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
    const dz = m.drop(1, bumps.lines);
    mill.lines.forEach((job, i) => {
      const y = lineY(i), on = !!traced?.lines.includes(i), busy = !!job && !traced, shake = busy ? Math.sin(m.age * 40 + i) * 0.03 : 0;
      box([COLLECTOR + 0.35, y - 0.25, 0.4], [-3.75, y + 0.25, 0.55], BELT, dz);
      // Molino.
      box([-3.7, y - 0.7, 0], [-2.3, y + 0.7, 1.2 + shake], tone(RED, on), dz);
      box([-3.45, y - 0.45, 1.2 + shake], [-2.55, y + 0.45, 1.65 + shake], tone(WHITE, on), dz);
      m.sign(String(i + 1), -3, y + 0.702, 0.6 + dz, 0.78);
      box([-2.3, y - 0.15, 0.5], [-1.8, y + 0.15, 0.8], STEEL, dz);
      // Batidora: la pasta se ve por arriba y las palas giran.
      box([-1.8, y - 0.65, 0.2], [0.5, y + 0.65, 1.05], tone(BLUE, on), dz);
      scene.add([-1.7, y - 0.55, 1.05 + dz], [0.4, y + 0.55, 1.06 + dz], () => {
        const z = 1.055 + dz, flat = (a: Vec, b: Vec, c: Vec, d: Vec, fill: string) => scene.polygon([a, b, c, d], fill);
        flat([-1.6, y - 0.45, z], [0.3, y - 0.45, z], [0.3, y + 0.45, z], [-1.6, y + 0.45, z], job && !traced ? OLIVES[job.load.variety] : on && traced ? OLIVES[mill.tanks[traced.tank].variety] ?? INK : INK);
        for (const x of [-1.1, -0.65, -0.2]) {
          const turn = busy ? Math.sin(m.age * 5 + x * 3) * 0.35 : 0.2;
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
    const dz = m.drop(2, bumps.tanks), rows = mill.tanks.map((_, i) => tankAt(i)[1] - 1.3), ends = [...rows, ...mill.lines.map((_, i) => lineY(i))];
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
    const dz = m.drop(3);
    // Báscula de salida.
    box([ROAD_OUT - 1.9, -SIDE + 0.2, 0], [ROAD_OUT - 1.3, -SIDE + 0.8, 1.9], WHITE, dz);
    box([ROAD_OUT - 2, -SIDE + 0.1, 1.9], [ROAD_OUT - 1.2, -SIDE + 0.9, 2.15], RED, dz);
    const { tanker } = mill;
    if (!tanker) return;
    const { y, alpha } = drive(tanker.at, 0), x = ROAD_OUT, full = clamp(tanker.at - 1);
    scene.alpha = traced ? 0 : alpha * m.settled(3);
    box([x - 0.65, y - 2, 0.3], [x + 0.65, y + 0.9, 0.5], INK);
    box([x - 0.6, y - 1.95, 0.5], [x + 0.6, y + 0.85, 1.5], WHITE);
    if (full > 0.03) box([x - 0.35, y - 1.7, 1.5], [x + 0.35, y - 1.7 + full * 2.3, 1.68], OIL);
    box([x - 0.6, y + 1, 0.3], [x + 0.6, y + 1.8, 1.6], MINT);
    if (tanker.at > 1 && tanker.at < 2) {
      const [tx, ty] = tankAt(tanker.stop);
      for (let i = 0; i < 9; i++) {
        const t = (m.age * 0.8 + i / 9) % 1;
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
        m.stream(olivePath(s.hopper, s.line), variety, 0.17, 1);
      }
      for (const line of traced.lines) m.stream(oilPath(line, traced.tank), OIL, 0.15, 2);
      return;
    }
    mill.lines.forEach((job, i) => {
      if (!job) return;
      if (job.work < 0.92) m.stream(olivePath(job.hopper, i), OLIVES[job.load.variety], 0.17, 1);
      if (job.work > 0.08) m.stream(oilPath(i, job.tank), OIL, 0.15, 2);
    });
  }

  const format = (n: number, digits = 0) => n.toLocaleString(texts.locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const status = root.querySelector<HTMLElement>(".mill-status span")!, find = root.querySelector<HTMLButtonElement>("[data-trace]")!;
  function show(tank: number) {
    traced = tank >= 0 ? mill.trace(tank) : null;
    find.setAttribute("aria-pressed", String(!!traced));
    status.parentElement!.classList.toggle("is-tracing", !!traced);
    status.textContent = !traced ? texts.ready : `${texts.tank} ${tank + 1}, ${texts.varieties[mill.tanks[tank].variety]}: ${
      [traced.loads, traced.hoppers.map((h) => h + 1), traced.lines.map((l) => l + 1)].map((ids, i) => `${texts.parts[i][ids.length > 1 ? 1 : 0]} ${list(ids, texts.and)}`).join(", ")}.`;
    m.waiting = !!traced;
    m.refresh();
  }
  // Cada pulsación pasa al siguiente depósito con aceite; después del último, la almazara sigue.
  find.addEventListener("click", () => {
    const next = mill.nextWithOil(traced?.tank ?? -1);
    if (next < 0 && !traced) status.textContent = texts.empty; else show(next);
  });

  for (const group of root.querySelectorAll<HTMLElement>("[data-size]")) {
    const what = group.dataset.size as Size;
    m.stepper(group, LIMITS[what], () => mill.size(what), (n) => {
      mill.set(what, n);
      bumps[what] = 1;
      if (traced) show(-1);
    });
  }

  function tankUnder(x: number, y: number) {
    const near = mill.tanks.map((_, i) => { const [sx, sy] = scene.at([...tankAt(i), 1.4]); return { i, d: Math.hypot(sx - x, (sy - y) * 0.7) }; }).sort((a, b) => a.d - b.d)[0];
    return near.d < m.unit * 1.15 ? near.i : -1;
  }
  m.start();
}
