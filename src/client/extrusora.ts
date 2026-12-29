import { DELAY, Extrusion, EXTRUSION_LIMITS, METRES, type Batch, type LineSize } from "./extrusion";
import { BELT, BLUE, INK, MINT, Maqueta, RED, STEEL, WHITE, YELLOW, list, settle, spread } from "./maqueta";
import { clamp } from "./motion";
import type { Vec } from "./solids";

const PALE = "#ffcdb4", FLOOR = "#ffb28f";
/** Colores del film y, por dentro, los de las otras dos capas. */
const FILMS = [BLUE, RED, MINT], INNER = ["", WHITE, YELLOW];
const SILO = -9, SCREW = -5.9, MANIFOLD = -1.7, TOP = 6.6, WINDER = 5, WINDER_Z = 1.75, PRINTER = 7.3, PALLET = 9.6, SIDE = 4.2, HALF = 1.7, RADIUS = 0.85, EXIT = 5.4;
const CORNERS: Vec[] = [-1, 1].flatMap((side): Vec[] => [[SILO - 1.2, side * SIDE, 0], [SILO - 1, side * 3.6, 3.8], [0, side * 2.3, TOP + 0.6], [PALLET + 2.4, side * SIDE, 0], [PALLET - 1.3, side * EXIT, 0], [PALLET + 2.4, side * EXIT, 0]]);

interface Texts { ready: string; changing: string; reel: string; parts: [one: string, many: string][]; colors: string[]; empty: string; and: string; locale: string }

/** Línea de film soplado: silos, extrusoras, globo, bobinadora, etiquetado y palé. */
export function setupExtrusion(root: HTMLElement) {
  const canvas = root.querySelector("canvas")!, ctx = canvas.getContext("2d");
  if (!ctx) return;
  const texts = JSON.parse(root.dataset.extrusion!) as Texts;
  const line = new Extrusion();
  for (let i = 0; i < 30 * 41; i++) line.step(1 / 30);
  let traced: Batch | null = null;
  const bumps = { layers: 0, lanes: 0 };
  const format = (n: number, digits = 0) => n.toLocaleString(texts.locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });

  const m: Maqueta = new Maqueta(root, canvas, ctx, {
    corners: CORNERS, yaw: [-0.4, -1.02], range: [-0.4, 0.75],
    paint: () => { floor(); silos(); screws(); tower(); winder(); belt(); pallet(); },
    step: (dt) => { line.step(dt); settle(bumps, dt); if (!traced) say(); },
    report: () => ({ kg: `${format(line.kg)} kg`, metres: `${format(line.metres / 1000, 1)} km`, reels: format(line.reels), pallets: format(line.pallets) }),
    tap: (x, y) => { const batch = under(x, y); show(batch && batch !== traced ? batch : null); },
    hot: (x, y) => !!under(x, y),
  });
  const { scene } = m, box = m.box.bind(m);

  /** Al rastrear una bobina, lo demás pierde el color. */
  const tone = (color: string, on = false) => (!traced || on ? color : PALE);
  const layerColour = (layer: number, colour: number) => (layer ? INNER[layer] : FILMS[colour]);
  /** Al rastrear, la línea se ve como estaba cuando salió esa bobina. */
  const recipe = () => traced ?? line.wanted;
  const siloY = (i: number) => spread(i, recipe().layers, 2.6);

  // ---- Dibujo ----

  function floor() {
    ctx!.globalAlpha = clamp(m.built * 4);
    for (const [a, b] of [[SILO - 1.2, -7.6], [-7.4, -0.9], [-0.7, 6.1], [6.3, 8.1]]) m.flat(a, -SIDE, b, SIDE, FLOOR);
    m.flat(PALLET - 1.3, -EXIT, PALLET + 2.4, EXIT, BELT);
    for (let y = 0.3 - EXIT; y < EXIT - 0.8; y += 1.5) m.flat(PALLET + 0.49, y, PALLET + 0.61, y + 0.8, "#8f8bc4");
    ctx!.globalAlpha = 1;
  }

  function silos() {
    const dz = m.drop(0, bumps.layers), { layers, colour } = recipe();
    for (let i = 0; i < layers; i++) {
      const y = siloY(i), pellets = layerColour(i, colour);
      box([SILO - 0.75, y - 0.75, 0], [SILO + 0.75, y + 0.75, 0.9], INK, dz);
      scene.cylinder(SILO, y, 0.9 + dz, 1.05, 2.5, STEEL, (px, py, r, h) => {
        const g = ctx!, w = r * 0.5, top = py - h * 0.84, tall = h * 0.7, level = 0.82 - 0.5 * ((m.age * 0.05 + i * 0.37) % 1);
        g.lineWidth = scene.line; g.strokeStyle = INK;
        g.fillStyle = "#8f97bd"; g.fillRect(px - w, top, w * 2, tall);
        g.fillStyle = pellets; g.fillRect(px - w, top + tall * (1 - level), w * 2, tall * level);
        g.strokeRect(px - w, top, w * 2, tall);
        g.fillStyle = INK; g.font = `800 ${r * 0.62}px Archivo, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText(String(i + 1), px, top + tall * 0.55);
      });
      // La granza va por un tubo hasta la tolva de su extrusora.
      box([SILO + 0.75, y - 0.18, 0.35], [SCREW - 0.55, y + 0.18, 0.6], BELT, dz);
      m.stream([[SILO + 1.1, y, 0.78], [SCREW - 0.75, y, 0.78]], pellets, 0.16, 1);
    }
  }

  function screws() {
    const dz = m.drop(1, bumps.layers), { layers, colour } = recipe();
    for (let i = 0; i < layers; i++) {
      const y = siloY(i), pellets = layerColour(i, colour);
      box([SCREW - 0.5, y - 0.6, 0], [-2.6, y + 0.6, 0.65], INK, dz);
      box([SCREW - 0.5, y - 0.5, 0.65], [SCREW + 0.5, y + 0.5, 1.5], YELLOW, dz);
      box([SCREW - 0.4, y - 0.4, 1.5], [SCREW + 0.4, y + 0.4, 1.8], pellets, dz);
      box([SCREW + 0.5, y - 0.33, 0.75], [-2.3, y + 0.33, 1.4], WHITE, dz);
      // Las resistencias calientan por turnos.
      for (let k = 0; k < 3; k++) {
        const x = SCREW + 0.95 + k * 0.85, hot = !traced && Math.sin(m.age * 3 - k * 0.9 + i) > 0;
        box([x, y - 0.42, 0.66], [x + 0.4, y + 0.42, 1.5], hot ? RED : "#ff8a5c", dz);
      }
      box([-2.3, y - 0.14, 0.9], [MANIFOLD - 0.14, y + 0.14, 1.2], STEEL, dz);
    }
    const end = Math.max(Math.abs(siloY(0)), 0.14) + 0.14;
    box([MANIFOLD - 0.14, -end, 0.9], [MANIFOLD + 0.14, end, 1.2], STEEL, dz);
    box([MANIFOLD + 0.14, -0.14, 0.9], [-0.95, 0.14, 1.2], STEEL, dz);
  }

  /** Radio del globo a cada altura: sale estrecho del cabezal, se infla y se cierra en los rodillos. */
  const swell = (f: number) => 0.62 + 0.78 * clamp(f / 0.3) ** 0.7 - 0.75 * clamp((f - 0.72) / 0.28) ** 1.6;

  function tower() {
    const dz = m.drop(2), film = traced ?? line.look(DELAY.bubble), base = 1.45, height = TOP - 0.3 - base, up = m.settled(2);
    scene.cylinder(0, 0, dz, 0.95, 1.45, RED);
    for (const y of [-2.1, 2.1]) box([-0.16, y - 0.16, 0], [0.16, y + 0.16, TOP + 0.35], INK, dz);
    drum(0, 0, TOP, 0.32, HALF + 0.24, STEEL, dz);
    if (up <= 0) return;
    // El globo crece desde el cabezal cuando la torre ya está en su sitio.
    scene.add([-1.4, -1.4, base], [1.4, 1.4, TOP - 0.32], () => {
      const g = ctx!, unit = m.unit, wide = (f: number) => swell(f) * (1 + Math.sin(m.age * 2 + f * 5) * 0.012) * unit;
      const shape = (scale: number) => {
        g.beginPath();
        for (let i = 0; i <= 24; i++) { const f = i / 24, [x, y] = scene.at([0, 0, base + height * up * f]); g.lineTo(x - wide(f) * scale, y); }
        for (let i = 24; i >= 0; i--) { const f = i / 24, [x, y] = scene.at([0, 0, base + height * up * f]); g.lineTo(x + wide(f) * scale, y); }
        g.closePath();
      };
      g.lineWidth = scene.line; g.strokeStyle = INK; g.lineJoin = "round";
      // Cada capa se ve por dentro de la anterior.
      for (let i = 0; i < film.layers; i++) {
        shape(1 - i * 0.3);
        g.globalAlpha = i ? 0.9 : 0.86; g.fillStyle = layerColour(i, film.colour); g.fill();
        g.globalAlpha = 1; g.stroke();
      }
      shape(1); g.save(); g.clip();
      g.lineWidth = scene.line * 1.4; g.strokeStyle = "#ffffffb0";
      for (let k = 0; k < 4; k++) {
        const f = (m.age * 0.22 + k / 4) % 1, [x, y] = scene.at([0, 0, base + height * up * f]);
        g.beginPath(); g.ellipse(x, y, wide(f), wide(f) * 0.5, 0, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
      }
      g.restore();
    });
  }

  /** Cilindro tumbado, con el eje de `y - half` a `y + half`. `front` pinta en su cara. */
  function drum(x: number, y: number, z: number, r: number, half: number, color: string, dz = 0, front?: (g: CanvasRenderingContext2D) => void) {
    scene.add([x - r, y - half, z - r + dz], [x + r, y + half, z + r + dz], () => {
      const N = 40, ring = (at: number, k = 1): Vec[] => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; return [x + Math.cos(a) * r * k, at, z + dz + Math.sin(a) * r * k]; });
      const [near, far] = [ring(y + half), ring(y - half)], [zx, zy] = scene.at([0, 0, 0]), [fx, fy] = scene.at([0, -1, 0]);
      // El contorno une la mitad de atrás que se ve con la mitad de delante.
      const [cx, cy] = scene.at([x, y + half, z + dz]);
      const outline = near.map((p, i) => {
        const [px, py] = scene.at(p), [qx, qy] = scene.at(near[(i + 1) % N]);
        const nx = qy - py, ny = px - qx, out = Math.sign(nx * (px - cx) + ny * (py - cy)) || 1;
        return (nx * (fx - zx) + ny * (fy - zy)) * out > 0 ? far[i] : p;
      });
      scene.polygon(outline, color);
      scene.polygon(near, color);
      if (front) m.face(x, y + half, z + dz, front);
    });
  }

  function reel(batch: Batch, x: number, z: number, labelled: boolean, y0 = 0) {
    const r = 0.36 + (RADIUS - 0.36) * Math.sqrt(batch.size), half = HALF / batch.lanes - 0.07, on = batch === traced, colour = tone(FILMS[batch.colour], on);
    for (let i = 0; i < batch.lanes; i++) {
      drum(x, y0 + spread(i, batch.lanes, (HALF * 2) / batch.lanes), z, r, half, colour, 0, (g) => {
        g.lineWidth = 6; g.strokeStyle = INK;
        for (let k = 0.5; k < r - 0.06; k += 0.14) { g.globalAlpha = 0.35; g.beginPath(); g.arc(0, 0, k * 100, 0, 7); g.stroke(); }
        g.globalAlpha = 1;
        g.beginPath(); g.arc(0, 0, 32, 0, 7); g.fillStyle = tone(WHITE, on); g.fill(); g.stroke();
        g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fillStyle = INK; g.fill();
        if (!labelled) return;
        g.fillStyle = WHITE; g.fillRect(-34, 24, 68, 44); g.strokeRect(-34, 24, 68, 44);
        g.fillStyle = INK; for (const [dx, w] of [[-26, 8], [-14, 4], [-5, 10], [10, 4], [18, 8]]) g.fillRect(dx, 32, w, 28);
      });
    }
    return r;
  }

  function winder() {
    const dz = m.drop(3, bumps.lanes), { winding } = line, film = traced ? null : line.look(DELAY.winder - 1);
    for (const y of [-2.05, 2.05]) box([WINDER - 0.4, y - 0.2, 0], [WINDER + 0.4, y + 0.2, WINDER_Z + 0.35], tone(y < 0 ? BLUE : YELLOW), dz);
    if (m.settled(3) < 1) return;
    const r = reel(winding, WINDER, WINDER_Z, false);
    // El film baja de la torre a la bobinadora, ya cortado en tantas tiras como bobinas.
    const from: Vec = [0.15, 0, TOP + 0.32], to: Vec = [WINDER - 0.1, 0, WINDER_Z + r], parts = 9, colour = film ? FILMS[film.colour] : PALE;
    for (let k = 0; k < parts; k++) {
      const at = (f: number): Vec => [from[0] + (to[0] - from[0]) * f, 0, from[2] + (to[2] - from[2]) * f - Math.sin(f * Math.PI) * 0.35];
      const [a, b] = [at(k / parts), at((k + 1) / parts)];
      scene.add([a[0], -HALF, b[2]], [b[0], HALF, a[2]], () => {
        for (let i = 0; i < winding.lanes; i++) {
          const y = spread(i, winding.lanes, (HALF * 2) / winding.lanes), half = HALF / winding.lanes - 0.07, e = 0.02;
          scene.polygon([[a[0], y - half, a[2]], [b[0] + e, y - half, b[2] - e], [b[0] + e, y + half, b[2] - e], [a[0], y + half, a[2]]], colour, null);
          for (const edge of [y - half, y + half]) {
            const [p, q] = [scene.at([a[0], edge, a[2]]), scene.at([b[0], edge, b[2]])], g = ctx!;
            g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.strokeStyle = INK; g.lineWidth = scene.line; g.stroke();
          }
          // Un brillo que baja con el film.
          const f = (m.age * 0.35) % 1 * parts - k;
          if (!traced && f >= 0 && f < 1) { const c = at((k + f) / parts), g = ctx!, [p, q] = [scene.at([c[0], y - half, c[2]]), scene.at([c[0], y + half, c[2]])]; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.strokeStyle = "#ffffffcc"; g.lineWidth = scene.line * 2; g.stroke(); }
        }
      });
    }
  }

  const REST = 0.55;
  /** De la bobinadora al palé: baja a la cinta y pasa por la impresora de etiquetas. */
  function spot(at: number, r: number): [number, number] {
    const down = clamp(at / 0.22), lift = clamp((at - 0.86) / 0.14);
    return [WINDER + (PALLET - 1.2 - WINDER) * at + 0.3 * lift, WINDER_Z + (REST + r - WINDER_Z) * down + Math.sin(down * Math.PI) * 0.4];
  }
  const radius = (b: Batch) => 0.36 + (RADIUS - 0.36) * Math.sqrt(b.size);

  function belt() {
    const dz = m.drop(3);
    box([WINDER + 0.75, -1.9, 0.25], [PALLET - 1.35, 1.9, REST], BELT, dz);
    for (const y of [-2.2, 2.2]) box([PRINTER - 0.25, y - 0.2, 0], [PRINTER + 0.25, y + 0.2, 2.6], tone(WHITE), dz);
    box([PRINTER - 0.35, -2.4, 2.6], [PRINTER + 0.35, 2.4, 3], tone(MINT), dz);
    if (m.settled(3) < 1) return;
    for (const { batch, at } of line.moving) {
      const [x, z] = spot(at, radius(batch));
      reel(batch, x, z, x > PRINTER);
    }
  }

  function pallet() {
    const dz = m.drop(3.3), go = line.leaving === null ? 0 : clamp(line.leaving, 0, 2), y = go > 0.6 ? ((go - 0.6) / 1.4) ** 2 * (EXIT - 0.6) : 0, shown = m.settled(3);
    scene.alpha = traced ? 1 : clamp((2 - go) * 4);
    box([PALLET - 1.2, y - 1.9, 0], [PALLET + 2.2, y + 1.9, 0.3], "#d99a4e", dz);
    if (shown >= 1) line.pallet.forEach((batch, i) => {
      const [x, z] = place(batch, i);
      reel(batch, x, z, true, y);
    });
    // La carretilla entra por detrás y empuja el palé hacia la salida.
    if (go > 0 && shown >= 1 && !traced) {
      const back = y - 2.1 - (1 - clamp(go / 0.6)) * (EXIT - 3), x = PALLET + 0.5;
      scene.alpha = clamp(go * 5) * clamp((2 - go) * 4);
      box([x - 0.7, back - 1.7, 0.2], [x + 0.7, back - 0.2, 1.1], RED);
      box([x - 0.6, back - 1.6, 1.1], [x + 0.6, back - 0.7, 2], INK);
      box([x - 0.6, back - 0.15, 0.1], [x + 0.6, back, 2.4], YELLOW);
    }
    scene.alpha = 1;
  }
  /** Dos bobinas abajo y la tercera encima, entre las dos. */
  function place(batch: Batch, i: number): [number, number] {
    const r = radius(batch), low = 0.3 + r;
    if (i < 2) return [PALLET - 0.35 + i * RADIUS * 2.02, low];
    const under = Math.max(...line.pallet.slice(0, 2).map(radius)), gap = RADIUS * 1.01;
    return [PALLET - 0.35 + gap, 0.3 + under + Math.sqrt(Math.max(0.05, (under + r) ** 2 - gap ** 2))];
  }

  // ---- Mandos ----

  const status = root.querySelector<HTMLElement>(".mill-status span")!, find = root.querySelector<HTMLButtonElement>("[data-trace]")!;
  function say() {
    const text = line.changing ? texts.changing : texts.ready;
    if (status.textContent !== text && !(status.textContent === texts.empty && !line.finished().length)) status.textContent = text;
  }
  function show(batch: Batch | null) {
    traced = batch;
    m.waiting = !!batch;
    find.setAttribute("aria-pressed", String(!!batch));
    status.parentElement!.classList.toggle("is-tracing", !!batch);
    if (batch) {
      const silos = Array.from({ length: batch.layers }, (_, i) => i + 1), many = batch.layers > 1 ? 1 : 0;
      status.textContent = `${texts.reel} ${batch.id}, ${texts.colors[batch.colour]}: ${format(Math.round(batch.size * METRES))} m, ${batch.layers} ${texts.parts[0][many]}, ${texts.parts[1][many]} ${list(silos, texts.and)}.`;
    } else say();
    m.refresh();
  }
  // Cada pulsación pasa a una bobina más antigua; después de la última, la línea sigue.
  find.addEventListener("click", () => {
    const all = line.finished();
    if (!all.length) { status.textContent = texts.empty; return; }
    show(all[traced ? all.indexOf(traced) + 1 : 0] ?? null);
  });

  for (const group of root.querySelectorAll<HTMLElement>("[data-size]")) {
    const what = group.dataset.size as LineSize;
    m.stepper(group, EXTRUSION_LIMITS[what], () => line.size(what), (n) => {
      line.set(what, n);
      bumps[what] = 1;
      show(null);
    });
  }
  const colours = [...root.querySelectorAll<HTMLButtonElement>("[data-film]")];
  colours.forEach((button, i) => button.addEventListener("click", () => {
    line.paint(i);
    colours.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
    show(null);
    m.refresh(10);
  }));

  function under(x: number, y: number) {
    const spots = [
      ...line.moving.map(({ batch, at }) => ({ batch, p: spot(at, radius(batch)) })),
      ...line.pallet.map((batch, i) => ({ batch, p: place(batch, i) })),
    ].map(({ batch, p }) => {
      // A lo largo de su eje: vale tocar la bobina en cualquier punto.
      const [a, b] = [scene.at([p[0], -HALF, p[1]]), scene.at([p[0], HALF, p[1]])], [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const f = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy));
      return { batch, d: Math.hypot(a[0] + dx * f - x, a[1] + dy * f - y) };
    }).sort((a, b) => a.d - b.d)[0];
    return spots && spots.d < m.unit * 1.1 ? spots.batch : null;
  }
  m.start();
}
