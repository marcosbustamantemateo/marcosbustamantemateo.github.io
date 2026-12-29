import { END, Line, START, STATIONS, type Part, type Station, type StationId } from "./line";
import { Scene, type Vec } from "./solids";

const COLORS = ["#2b59ff", "#ff4d3d", "#17c98b"];
const YELLOW = "#ffc21a", WHITE = "#ffffff", INK = "#171437", STEEL = "#c9cfe6", RED = "#ff4d3d", GREEN = "#17c98b", BLUE = "#2b59ff";
const TOP = 0.85; // Altura de la cinta.
const TUNNEL = [0.05, 2.15] as const;
const PALLET_X = 7.75;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const bounce = (t: number) => (t >= 1 ? 1 : 1 - Math.cos(t * 9) * Math.exp(-t * 5.2));

interface Texts { stations: Record<StationId, string>; broken: string; fixed: string; painted: string[]; running: string; paused: string; pause: string; play: string }

export function setupFactory(root: HTMLElement) {
  const canvas = root.querySelector("canvas")!, ctx = canvas.getContext("2d");
  if (!ctx) return;
  const texts = JSON.parse(root.dataset.plant!) as Texts;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const line = new Line();
  for (let i = 0; i < 60 * 45; i++) line.step(1 / 60); // La línea ya está en marcha cuando se ve.
  line.made = 0;
  line.worker.x = 7;

  const scene = new Scene(ctx, { yaw: 0, pitch: 0, scale: 1, cx: 0, cy: 0 });
  const hero = root.closest<HTMLElement>(".hero")!;
  let width = 0, height = 0, ratio = 1, small = false;
  let running = true, speed = 1, visible = true, age = still ? 9 : 0, frame = 0, before = 0;
  let turn = 0, turnTo = 0, dragged = 0, left = 0;
  let hover: StationId | null = null;
  const bumps: Record<string, number> = {};

  const resize = () => {
    const box = canvas.getBoundingClientRect();
    ratio = Math.min(devicePixelRatio || 1, 2);
    width = box.width; height = box.height; small = width < 760;
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    if (still) draw();
  };

  // ---- Piezas y máquinas ----

  const drop = (i: number) => (1 - bounce(clamp((age - 0.15 - i * 0.13) / 0.9))) * 9;
  const lift = (min: Vec, max: Vec, dz: number): [Vec, Vec] => [[min[0], min[1], min[2] + dz], [max[0], max[1], max[2] + dz]];
  const block = (min: Vec, max: Vec, color: string, dz = 0) => scene.box(...lift(min, max, dz), color);

  function part(p: Part, x = p.x, y = p.y, z = TOP + p.z, clip = true) {
    const s = 0.36, h = p.pressed ? 0.42 : 0.72;
    let [x0, x1] = [x - s, x + s];
    // Dentro del túnel no se ve: se dibuja solo lo que asoma.
    if (clip && x0 < TUNNEL[1] && x1 > TUNNEL[0]) {
      if (x < TUNNEL[0]) x1 = TUNNEL[0]; else if (x > TUNNEL[1]) x0 = TUNNEL[1]; else return;
      if (x1 - x0 < 0.02) return;
    }
    const color = p.bad ? RED : p.painted ? COLORS[p.color] : WHITE;
    scene.box([x0, y - s, z], [x1, y + s, z + h], color);
    if (p.capped) scene.box([Math.max(x0, x - 0.2), y - 0.2, z + h], [Math.min(x1, x + 0.2), y + 0.2, z + h + 0.2], p.painted ? color : YELLOW);
  }

  function beacon(s: Station, x: number, y: number, z: number) {
    const on = s.broken ? Math.sin(age * 14) > 0 : true;
    scene.cylinder(x, y, z, 0.13, 0.26, s.broken ? (on ? RED : INK) : GREEN);
  }

  function smoke(s: Station, z: number) {
    if (!s.broken) return;
    scene.add([s.x - 0.1, -0.1, z + 1], [s.x + 0.1, 0.1, z + 3], () => {
      for (let i = 0; i < 4; i++) {
        const t = (age * 0.7 + i / 4) % 1, [px, py] = scene.at([s.x + Math.sin(i * 9 + age) * 0.2, 0, z + t * 1.7]);
        ctx!.beginPath(); ctx!.arc(px, py, (0.12 + t * 0.32) * unit, 0, 7);
        ctx!.fillStyle = INK; ctx!.globalAlpha = 0.75 * (1 - t); ctx!.fill(); ctx!.globalAlpha = 1;
      }
    });
  }

  const machines: Record<StationId, (s: Station, dz: number) => void> = {
    press(s, dz) {
      const { x } = s, down = s.part && !s.broken ? Math.sin(clamp(s.work) * Math.PI) ** 2 : 0;
      for (const y of [-0.95, 0.75]) block([x - 0.25, y, 0], [x + 0.25, y + 0.2, 3.1], BLUE, dz);
      block([x - 0.55, -1.05, 3.1], [x + 0.55, 1.05, 3.65], BLUE, dz);
      const z = 2.25 - down * 0.86;
      scene.cylinder(x, 0, z + 0.35 + dz, 0.16, 3.1 - z - 0.35, STEEL);
      block([x - 0.5, -0.5, z], [x + 0.5, 0.5, z + 0.35], YELLOW, dz);
      beacon(s, x, 0, 3.65 + dz); smoke(s, 3.7);
    },
    robot(s, dz) {
      const { x } = s, t = s.part && !s.broken ? s.work : 0, reach = Math.sin(clamp(t) * Math.PI);
      scene.cylinder(x, -1.75, dz, 0.55, 0.5, INK);
      scene.cylinder(x, -1.75, 0.5 + dz, 0.4, 0.6, RED);
      const hand: Vec = [x + 0.9 - reach * 0.9, -1.3 + reach * 1.3, 2.15 - reach * 0.32 + dz];
      const wrist: Vec = [hand[0], hand[1], hand[2] + 0.55];
      scene.arm([[x, -1.75, 1.1 + dz], [x - 0.35 + reach * 0.25, -1.9 + reach * 0.4, 2.75 + dz], wrist, hand], 0.34, s.broken ? "#8d90a8" : RED);
      if (s.part && !s.part.capped) scene.box([hand[0] - 0.2, hand[1] - 0.2, hand[2] - 0.35], [hand[0] + 0.2, hand[1] + 0.2, hand[2] - 0.15], YELLOW);
      block([x - 1.35, -2.1, 0], [x - 0.75, -1.5, 0.7], WHITE, dz);
      for (let i = 0; i < 3; i++) block([x - 1.25, -2, 0.7 + i * 0.22], [x - 0.85, -1.6, 0.92 + i * 0.22], YELLOW, dz);
      beacon(s, x + 0.9, -1.9, dz); smoke(s, 2.4);
    },
    paint(s, dz) {
      const [a, b] = TUNNEL, paint = COLORS[line.color];
      block([a, -0.95, 0], [b, 0.95, 2.35], WHITE, dz);
      scene.add([a - 0.01, -0.6, 0.86 + dz], [a - 0.005, 0.6, 1.95 + dz], () => { if (Math.sin(yaw) > 0) scene.polygon([[a, -0.6, 0.86 + dz], [a, 0.6, 0.86 + dz], [a, 0.6, 1.95 + dz], [a, -0.6, 1.95 + dz]], INK); });
      scene.add([b + 0.005, -0.6, 0.86 + dz], [b + 0.01, 0.6, 1.95 + dz], () => { if (Math.sin(yaw) < 0) scene.polygon([[b, -0.6, 0.86 + dz], [b, 0.6, 0.86 + dz], [b, 0.6, 1.95 + dz], [b, -0.6, 1.95 + dz]], INK); });
      // Ventana con el color elegido, que se enciende al pintar.
      const busy = s.part && !s.broken;
      scene.add([a + 0.35, 0.955, 1 + dz], [b - 0.35, 0.96, 1.9 + dz], () => {
        const face = (z0: number, z1: number, fill: string) => scene.polygon([[a + 0.35, 0.96, z0 + dz], [b - 0.35, 0.96, z0 + dz], [b - 0.35, 0.96, z1 + dz], [a + 0.35, 0.96, z1 + dz]], fill);
        face(1, 1.9, busy ? paint : INK);
      });
      scene.cylinder((a + b) / 2 - 0.45, -0.2, 2.35 + dz, 0.42, 0.95, paint);
      scene.cylinder((a + b) / 2 + 0.55, -0.35, 2.35 + dz, 0.2, 1.3, STEEL);
      beacon(s, b - 0.25, 0.6, 2.35 + dz); smoke(s, 3.3);
    },
    quality(s, dz) {
      const { x } = s, busy = s.part && !s.broken;
      for (const y of [-0.95, 0.8]) block([x - 0.12, y, 0], [x + 0.12, y + 0.15, 2.6], INK, dz);
      block([x - 0.3, -1, 2.6], [x + 0.3, 1, 2.85], WHITE, dz);
      block([x - 0.24, -0.24, 2.2], [x + 0.24, 0.24, 2.6], BLUE, dz);
      if (busy) {
        const sweep = Math.sin(s.work * Math.PI * 2) * 0.4;
        scene.add([x - 0.45, -0.45, 1.5], [x + 0.45, 0.45, 2.19], () => {
          const g = ctx!; g.globalAlpha = 0.55;
          scene.polygon([[x, 0, 2.2 + dz], [x + sweep, -0.45, 1.45 + dz], [x + sweep, 0.45, 1.45 + dz]], GREEN, null);
          g.globalAlpha = 1;
        });
      }
      block([x - 0.5, 1.35, 0], [x + 0.5, 2.15, 0.55], RED, dz); // Cajón de rechazos.
      beacon(s, x, -0.8, 2.85 + dz); smoke(s, 2.9);
    },
    pack(s, dz) {
      const away = line.shipping ? clamp(line.shipping / 1.1) ** 2 * 9 : 0, back = line.shipping > 1.1 ? (1 - clamp((line.shipping - 1.1) / 0.9)) * 5 : 0;
      const px = PALLET_X, py = -away * (line.shipping <= 1.1 ? 1 : 0), pz = back;
      block([px - 0.95, -0.95 + py, 0 + pz], [px + 0.95, 0.95 + py, 0.22 + pz], "#d98e3f", dz);
      line.packed.forEach((p, i) => part(p, px + (i % 2 ? 0.45 : -0.45), (i % 4 < 2 ? -0.45 : 0.45) + py, 0.22 + dz + Math.floor(i / 4) * 0.63, false));
      block([END - 0.35, -1.15, 0], [END + 0.1, -0.75, 1.9], INK, dz);
      block([END - 0.4, -1.2, 1.9], [END + 0.15, -0.55, 2.5], GREEN, dz);
      beacon(s, END - 0.12, -0.9, 2.5 + dz); smoke(s, 2.4);
    },
  };

  function worker() {
    const w = line.worker, x = w.x, y = 2.75, swing = w.walking ? Math.sin(age * 13) * 0.16 : 0;
    const dz = drop(8), hit = !w.walking && w.target ? Math.abs(Math.sin(age * 9)) * 0.45 : 0;
    scene.box([x - 0.16 + swing, y - 0.2, dz], [x + 0.06 + swing, y - 0.02, 0.45 + dz], INK);
    scene.box([x - 0.16 - swing, y + 0.02, dz], [x + 0.06 - swing, y + 0.2, 0.45 + dz], INK);
    scene.cylinder(x - 0.05, y, 0.45 + dz, 0.27, 0.62, BLUE);
    scene.ball(x - 0.05, y, 1.3 + dz, 0.25, "#f3c39b");
    scene.cylinder(x - 0.05, y, 1.4 + dz, 0.29, 0.09, WHITE);
    scene.cylinder(x - 0.05, y, 1.49 + dz, 0.2, 0.13, WHITE);
    if (hit || w.walking) scene.arm([[x + 0.2, y - 0.15, 0.95 + dz], [x + 0.45, y - 0.35, 1.05 + hit + dz]], 0.13, STEEL);
  }

  function belt() {
    const dz = drop(0), pieces = 6, from = START - 0.4, size = (END + 0.45 - from) / pieces;
    for (let i = 0; i < pieces; i++) {
      const a = from + i * size, b = a + size;
      for (const y of [-0.5, 0.36]) scene.box([a + size / 2 - 0.1, y, dz], [a + size / 2 + 0.1, y + 0.14, TOP - 0.25 + dz], INK);
      scene.box([a, -0.58, TOP - 0.25 + dz], [b, 0.58, TOP + dz], "#3a3768");
      scene.add([a, -0.58, TOP + dz], [b, 0.58, TOP + dz + 0.002], () => {
        const offset = line.moving % 0.5;
        ctx!.strokeStyle = "#6f6ba6"; ctx!.lineWidth = scene.line; ctx!.beginPath();
        for (let x = Math.ceil((a - offset) / 0.5) * 0.5 + offset; x < b; x += 0.5) { ctx!.moveTo(...scene.at([x, -0.5, TOP + dz])); ctx!.lineTo(...scene.at([x, 0.5, TOP + dz])); }
        ctx!.stroke();
      });
    }
    // Tolva de la que salen las piezas.
    scene.box([START - 0.75, -0.85, dz], [START + 0.45, 0.85, 2.3 + dz], RED);
    scene.box([START - 0.55, -0.65, 2.3 + dz], [START + 0.25, 0.65, 2.75 + dz], WHITE);
  }

  function floor() {
    const flat = (x0: number, y0: number, x1: number, y1: number, fill: string) => scene.polygon([[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], fill, null);
    const appear = clamp((age - 0.1) / 0.5);
    ctx!.globalAlpha = appear;
    flat(-9.9, -2.9, 9.3, 3.5, "#ffd046");
    for (let x = -9.6; x < 9; x += 1.1) flat(x, 3.2, x + 0.6, 3.36, INK);
    // Sombras: el mismo sol para todo.
    const dark = "#e39f00";
    flat(START - 0.8, 0.2, END + 0.9, 1.05, dark);
    for (const s of line.stations.slice(0, 4)) flat(s.x - 0.5, -0.6, s.x + 1.3, 1.35, dark);
    flat(PALLET_X - 0.8, -0.6, PALLET_X + 1.4, 1.35, dark);
    flat(line.worker.x - 0.2, 2.65, line.worker.x + 0.55, 3.05, dark);
    ctx!.globalAlpha = 1;
  }

  // ---- Cámara y bucle ----

  let yaw = 0, unit = 1;
  function draw() {
    left = clamp(-hero.getBoundingClientRect().top / hero.offsetHeight);
    // En una pantalla estrecha la línea se aleja en diagonal; en una ancha, casi de frente. Al bajar, gira.
    const base = small ? 0.95 : 0.42;
    yaw = base + turn + dragged + left * (small ? -0.75 : 0.65);
    const pitch = small ? 0.62 : 0.5 + left * 0.35;
    const spanX = 19.2 * Math.abs(Math.cos(yaw)) + 6.4 * Math.abs(Math.sin(yaw));
    const spanY = (19.2 * Math.abs(Math.sin(yaw)) + 6.4 * Math.abs(Math.cos(yaw))) * Math.sin(pitch) + 3.6 * Math.cos(pitch);
    unit = Math.min((width * 0.97) / spanX, (height * 0.97) / spanY) * (1 + left * 0.25);
    ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx!.clearRect(0, 0, width, height);
    scene.begin({ yaw, pitch, scale: unit, cx: width / 2 + 0.3 * unit * Math.cos(yaw), cy: height / 2 + 1.1 * unit });
    floor(); belt();
    for (const p of line.parts) if (p.x > START + 0.1) part(p, p.x, p.y, TOP + p.z + drop(1));
    line.stations.forEach((s, i) => machines[s.id](s, drop(i + 2) + Math.abs(Math.sin((bumps[s.id] ?? 0) * Math.PI)) * 0.3));
    worker();
    scene.end();
  }

  function tick(now: number) {
    frame = 0;
    const dt = Math.min(0.05, (now - before) / 1000 || 0.016);
    before = now; age += dt;
    turn += (turnTo - turn) * Math.min(1, dt * 5);
    for (const id of STATIONS) bumps[id] = Math.max(0, (bumps[id] ?? 0) - dt * 2.5);
    if (hover && !bumps[hover]) bumps[hover] = 1;
    if (running && age > 1.2) for (let i = 0; i < speed; i++) line.step(dt);
    draw();
    if (age * 4 % 1 < dt * 4) report();
    loop();
  }
  const loop = () => { if (!frame && visible && !still && !document.hidden) frame = requestAnimationFrame(tick); };

  // ---- Mandos ----

  const get = <T extends Element>(q: string) => root.querySelector<T>(q)!;
  const status = get<HTMLElement>(".desk-status span"), ring = get<SVGCircleElement>("[data-ring]"), oee = get<HTMLElement>("[data-oee]"), units = get<HTMLElement>("[data-units]");
  const keys = [...root.querySelectorAll<HTMLButtonElement>("[data-station]")];
  const say = (text: string, bad = false) => { status.textContent = text; status.parentElement!.classList.toggle("is-bad", bad); };

  function report() {
    const value = Math.round(line.oee * 100);
    if (oee.textContent !== `${value} %`) oee.textContent = `${value} %`;
    ring.style.strokeDashoffset = String(100 - value);
    ring.style.stroke = value > 80 ? GREEN : value > 55 ? YELLOW : RED;
    if (units.textContent !== String(line.made)) units.textContent = String(line.made);
  }

  function hitMachine(id: StationId) {
    const station = line.stations.find((s) => s.id === id)!;
    line.break(id);
    bumps[id] = 1;
    // Con la línea parada no iría nadie a arreglarla.
    if (station.broken && !running) setRunning(true);
    tell();
    sync();
  }
  function sync() {
    for (const key of keys) key.setAttribute("aria-pressed", String(line.stations.find((s) => s.id === key.dataset.station)!.broken));
    if (still) draw();
  }
  /** Mientras quede una avería, es lo que hay que contar. */
  function tell(otherwise?: string) {
    const down = line.worker.target?.broken ? line.worker.target : line.stations.find((s) => s.broken);
    if (down) say(texts.broken.replace("{m}", texts.stations[down.id]), true);
    else if (otherwise) say(otherwise);
  }
  line.onFixed = (s) => { tell(texts.fixed.replace("{m}", texts.stations[s.id])); sync(); };

  for (const key of keys) {
    const id = key.dataset.station as StationId;
    key.addEventListener("click", () => hitMachine(id));
    key.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hover = id; });
    key.addEventListener("pointerleave", () => { hover = null; });
  }
  const swatches = [...root.querySelectorAll<HTMLButtonElement>("[data-color]")];
  for (const swatch of swatches) swatch.addEventListener("click", () => {
    line.color = Number(swatch.dataset.color); bumps.paint = 1;
    tell(texts.painted[line.color]);
    for (const s of swatches) s.setAttribute("aria-pressed", String(s === swatch));
    if (still) draw();
  });
  const run = get<HTMLButtonElement>("[data-run]"), fast = get<HTMLButtonElement>("[data-speed]");
  function setRunning(on: boolean) {
    running = on;
    run.setAttribute("aria-label", on ? texts.pause : texts.play);
    run.classList.toggle("is-stopped", !on);
    if (on) tell(texts.running); else say(texts.paused);
  }
  run.addEventListener("click", () => setRunning(!running));
  fast.addEventListener("click", () => { speed = speed === 1 ? 3 : 1; fast.setAttribute("aria-pressed", String(speed > 1)); });

  // Tocar una máquina en el dibujo hace lo mismo que su botón; arrastrar gira la planta.
  const stationAt = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top;
    const near = line.stations.map((s) => {
      const [sx, sy] = scene.at([s.id === "pack" ? 6.9 : s.x, s.id === "robot" ? -0.9 : 0, 1.7]);
      return { id: s.id, d: Math.hypot(sx - x, (sy - y) * 0.8) };
    }).sort((a, b) => a.d - b.d)[0];
    return near.d < unit * 1.55 ? near.id : null;
  };
  let grab: { x: number; from: number; moved: boolean } | null = null;
  canvas.addEventListener("pointerdown", (e) => { grab = { x: e.clientX, from: dragged, moved: false }; });
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") turnTo = (e.clientX / innerWidth - 0.5) * 0.28;
    if (grab) {
      const dx = e.clientX - grab.x;
      if (Math.abs(dx) > 6) grab.moved = true;
      if (grab.moved) dragged = clamp(grab.from + dx / 420, -0.75, 0.75);
    } else if (e.target === canvas) {
      hover = stationAt(e);
      canvas.style.cursor = hover ? "pointer" : "grab";
    } else if (!(e.target as Element).closest?.("[data-station]")) hover = null;
  }, { passive: true });
  addEventListener("pointerup", (e) => {
    if (grab && !grab.moved && e.target === canvas) { const id = stationAt(e); if (id) hitMachine(id); }
    grab = null;
  });
  addEventListener("pointercancel", () => { grab = null; });

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; before = 0; loop(); }).observe(canvas);
  document.addEventListener("visibilitychange", () => { before = 0; loop(); });
  resize(); report();
  root.classList.add(still ? "is-still" : "is-ready");
  if (still) draw(); else loop();
}
