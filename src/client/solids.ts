/**
 * Dibujo 3D mínimo sobre un canvas 2D: cajas y cilindros con contorno, vistos en proyección ortogonal.
 * x va a lo largo de la cinta, y hacia quien mira, z hacia arriba.
 */
export type Vec = [x: number, y: number, z: number];
export interface Camera { yaw: number; pitch: number; scale: number; cx: number; cy: number }

interface Solid { min: Vec; max: Vec; draw: () => void; behind: Solid[]; done: boolean }

const INK = "#171437";
const LIGHT: Vec = [-0.42, 0.36, 0.83];

function shade(hex: string, amount: number) {
  const value = parseInt(hex.slice(1), 16);
  const mix = (shift: number, dark: number) => {
    const c = (value >> shift) & 255;
    return Math.round(amount < 0 ? c + (dark - c) * -amount : c + (255 - c) * amount);
  };
  return `rgb(${mix(16, 23)},${mix(8, 20)},${mix(0, 55)})`;
}

export class Scene {
  private solids: Solid[] = [];
  private view: Vec = [0, 0, 1];
  private sin = 0; private cos = 1; private sinP = 0; private cosP = 1;
  line = 1.5;
  /** Transparencia de lo que se añada a partir de ahora. */
  alpha = 1;

  constructor(readonly ctx: CanvasRenderingContext2D, private cam: Camera) {}

  begin(cam: Camera) {
    this.cam = cam;
    this.sin = Math.sin(cam.yaw); this.cos = Math.cos(cam.yaw);
    this.sinP = Math.sin(cam.pitch); this.cosP = Math.cos(cam.pitch);
    this.view = [-this.sin * this.cosP, this.cos * this.cosP, this.sinP];
    this.line = Math.max(1, cam.scale * 0.045);
    this.solids = [];
  }

  at([x, y, z]: Vec): [number, number] {
    const { cx, cy, scale } = this.cam;
    return [cx + (x * this.cos + y * this.sin) * scale, cy + ((y * this.cos - x * this.sin) * this.sinP - z * this.cosP) * scale];
  }

  polygon(points: Vec[], fill: string, stroke: string | null = INK) {
    const { ctx } = this;
    ctx.beginPath();
    points.forEach((p, i) => { const [x, y] = this.at(p); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = this.line; ctx.lineJoin = "round"; ctx.stroke(); }
  }

  private face(points: Vec[], n: Vec, color: string) {
    if (n[0] * this.view[0] + n[1] * this.view[1] + n[2] * this.view[2] <= 0.001) return;
    const light = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
    this.polygon(points, shade(color, light > 0.6 ? 0.12 : light > 0 ? -0.1 : -0.3));
  }

  add(min: Vec, max: Vec, draw: () => void) {
    const { ctx, alpha } = this;
    if (alpha <= 0) return;
    this.solids.push({ min, max, draw: alpha < 1 ? () => { ctx.globalAlpha = alpha; draw(); ctx.globalAlpha = 1; } : draw, behind: [], done: false });
  }

  /** Caja por sus esquinas. */
  box(min: Vec, max: Vec, color: string) {
    const [a, b, c] = min, [d, e, f] = max;
    this.add(min, max, () => {
      this.face([[a, b, c], [a, e, c], [a, e, f], [a, b, f]], [-1, 0, 0], color);
      this.face([[d, b, c], [d, e, c], [d, e, f], [d, b, f]], [1, 0, 0], color);
      this.face([[a, e, c], [d, e, c], [d, e, f], [a, e, f]], [0, 1, 0], color);
      this.face([[a, b, f], [d, b, f], [d, e, f], [a, e, f]], [0, 0, 1], color);
    });
  }

  /** Cilindro vertical con base en (x, y, z). `front` dibuja encima, con el punto delantero de la base y el radio en píxeles. */
  cylinder(x: number, y: number, z: number, r: number, h: number, color: string, front?: (px: number, py: number, radius: number, height: number) => void) {
    this.add([x - r, y - r, z], [x + r, y + r, z + h], () => {
      const { ctx } = this;
      const [bx, by] = this.at([x, y, z]), [, ty] = this.at([x, y, z + h]);
      const rx = r * this.cam.scale, ry = rx * this.sinP;
      ctx.strokeStyle = INK; ctx.lineWidth = this.line;
      ctx.beginPath(); ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI); ctx.lineTo(bx - rx, ty); ctx.ellipse(bx, ty, rx, ry, 0, Math.PI, 0, true); ctx.closePath();
      ctx.fillStyle = shade(color, -0.12); ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = shade(color, -0.3); ctx.fillRect(bx + rx * 0.35, ty - ry, rx, by - ty + ry * 2); ctx.restore();
      ctx.stroke();
      ctx.beginPath(); ctx.ellipse(bx, ty, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = shade(color, 0.12); ctx.fill(); ctx.stroke();
      front?.(bx, by + ry, rx, by - ty);
    });
  }

  ball(x: number, y: number, z: number, r: number, color: string) {
    this.add([x - r, y - r, z - r], [x + r, y + r, z + r], () => {
      const { ctx } = this, [px, py] = this.at([x, y, z]);
      ctx.beginPath(); ctx.arc(px, py, r * this.cam.scale, 0, Math.PI * 2);
      ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = this.line; ctx.stroke();
    });
  }

  /** Brazo articulado: tramos gruesos con contorno. */
  arm(points: Vec[], width: number, color: string) {
    const min = [0, 1, 2].map((i) => Math.min(...points.map((p) => p[i])) - width / 2) as Vec;
    const max = [0, 1, 2].map((i) => Math.max(...points.map((p) => p[i])) + width / 2) as Vec;
    this.add(min, max, () => {
      const { ctx } = this, screen = points.map((p) => this.at(p)), w = width * this.cam.scale;
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      for (const [style, size] of [[INK, w + this.line * 2], [color, w]] as const) {
        ctx.beginPath(); screen.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.strokeStyle = style; ctx.lineWidth = size; ctx.stroke();
      }
      ctx.fillStyle = "#fff"; ctx.strokeStyle = INK; ctx.lineWidth = this.line;
      for (const [x, y] of screen) { ctx.beginPath(); ctx.arc(x, y, w * 0.26, 0, 7); ctx.fill(); ctx.stroke(); }
    });
  }

  /** Dibuja de atrás hacia delante. Dos cuerpos se ordenan por el eje que los separa. */
  end() {
    const { solids, view } = this;
    const screen = solids.map(({ min, max }) => {
      let [l, t, r, b] = [Infinity, Infinity, -Infinity, -Infinity];
      for (const x of [min[0], max[0]]) for (const y of [min[1], max[1]]) for (const z of [min[2], max[2]]) {
        const [sx, sy] = this.at([x, y, z]);
        l = Math.min(l, sx); r = Math.max(r, sx); t = Math.min(t, sy); b = Math.max(b, sy);
      }
      return [l, t, r, b];
    });
    const E = 1e-3;
    for (let i = 0; i < solids.length; i++) for (let j = i + 1; j < solids.length; j++) {
      const p = screen[i], q = screen[j];
      if (p[0] > q[2] || q[0] > p[2] || p[1] > q[3] || q[1] > p[3]) continue;
      const a = solids[i], b = solids[j];
      // La altura manda; después, lo cerca que está de quien mira.
      let first: Solid | null = null;
      for (const k of [2, 1, 0]) {
        const sign = view[k] >= 0 ? 1 : -1;
        if (a.max[k] <= b.min[k] + E) { first = sign > 0 ? a : b; break; }
        if (b.max[k] <= a.min[k] + E) { first = sign > 0 ? b : a; break; }
      }
      if (first === a) b.behind.push(a);
      else if (first === b) a.behind.push(b);
    }
    const visit = (s: Solid) => {
      if (s.done) return;
      s.done = true;
      s.behind.forEach(visit);
      s.draw();
    };
    solids.forEach(visit);
  }
}
