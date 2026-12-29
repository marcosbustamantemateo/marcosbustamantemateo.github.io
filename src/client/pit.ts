import { still } from "./motion";

interface Ball { el: HTMLElement; group: string; x: number; y: number; vx: number; vy: number; r: number; to: number; spin: number }

/** Las tecnologías caen al bajar la página y salen volando hacia arriba al subir. Se pueden lanzar y filtrar. */
export function setupPit(pit: HTMLElement, filters: HTMLElement) {
  const buttons = [...filters.querySelectorAll("button")];
  const items = [...pit.children] as HTMLElement[];
  const choose = (group: string) => {
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.group === group));
    for (const el of items) el.classList.toggle("is-dim", group !== "" && el.dataset.group !== group);
  };
  if (still) {
    filters.addEventListener("click", (e) => { const b = (e.target as Element).closest("button"); if (b) choose(b.dataset.group!); });
    return;
  }

  pit.classList.add("is-live");
  let width = 0, height = 0, base = 0, small = false, named: Ball | null = null, inside = false, visible = false, frame = 0, chosen = "";
  const balls: Ball[] = items.map((el) => ({ el, group: el.dataset.group!, x: 0, y: 0, vx: 0, vy: 0, r: 40, to: 40, spin: 0 }));

  const size = () => {
    width = pit.clientWidth; height = pit.clientHeight;
    // El tamaño sale de repartir el sitio entre todas las piezas.
    base = Math.min(56, Math.sqrt((width * height * 0.6) / balls.length / Math.PI));
    // Si el nombre no se va a leer, la ficha enseña solo su icono; al tocarla crece y lo dice.
    small = base < 40;
    pit.classList.toggle("is-small", small);
    pit.style.setProperty("--size", `${(base * 2).toFixed(1)}px`);
    for (const b of balls) { b.to = goal(b); b.r = b.to; b.x = Math.min(Math.max(b.x, b.r), width - b.r); }
    wake();
  };
  const goal = (b: Ball) => base * (b === named ? 1.95 : chosen === "" ? 1 : b.group === chosen ? (small ? 1.8 : 1.35) : small ? 0.55 : 0.72);
  const retarget = () => {
    for (const b of balls) { b.to = goal(b); b.el.classList.toggle("is-named", b === named || (chosen !== "" && b.group === chosen)); }
  };
  const place = () => balls.forEach((b, i) => { b.x = b.r + ((i * 0.618) % 1) * (width - 2 * b.r); b.y = -b.r - (i / balls.length) * height * 1.7; b.vx = b.vy = 0; });

  let grabbed: Ball | null = null, px = 0, py = 0, pvx = 0, pvy = 0, calm = 0;
  function step(dt: number) {
    const g = inside ? 1700 : -2600;
    for (const b of balls) {
      b.r += (b.to - b.r) * Math.min(1, dt * 8);
      if (b === grabbed) { b.vx = (px - b.x) / dt * 0.35; b.vy = (py - b.y) / dt * 0.35; } else b.vy += g * dt;
      b.vx *= 0.995; b.x += b.vx * dt; b.y += b.vy * dt;
    }
    for (let k = 0; k < 4; k++) {
      for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i], b = balls[j], dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, push = (min - d) / 2;
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        const speed = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (speed < 0) { const imp = speed * (speed < -160 ? 0.62 : 0.5); a.vx += nx * imp; a.vy += ny * imp; b.vx -= nx * imp; b.vy -= ny * imp; }
      }
      for (const b of balls) {
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.5; }
        if (b.x > width - b.r) { b.x = width - b.r; b.vx = -Math.abs(b.vx) * 0.5; }
        if (inside && b.y > height - b.r) { b.y = height - b.r; b.vy = b.vy > 160 ? -b.vy * 0.35 : 0; b.vx *= 0.97; }
        if (!inside && b.y < -height) { b.y = -height; b.vy = 0; }
      }
    }
  }
  let before = 0;
  function tick(now: number) {
    frame = 0;
    const dt = Math.min(0.032, (now - before) / 1000 || 0.016) / 2;
    before = now;
    step(dt); step(dt);
    let fastest = 0;
    for (const b of balls) {
      fastest = Math.max(fastest, Math.abs(b.vx) + Math.abs(b.vy), Math.abs(b.to - b.r) * 20);
      b.spin += (b.vx * 0.06 - b.spin) * 0.12;
      b.el.style.transform = `translate(${(b.x - base).toFixed(1)}px,${(b.y - base).toFixed(1)}px) rotate(${Math.max(-25, Math.min(25, b.spin)).toFixed(1)}deg) scale(${(b.r / base).toFixed(3)})`;
    }
    // Cuando todo se ha posado, se deja de calcular.
    calm = fastest < 45 && !grabbed ? calm + 1 : 0;
    if (visible && calm < 50) frame = requestAnimationFrame(tick);
  }
  function wake() { calm = 0; if (!frame && visible) { before = performance.now(); frame = requestAnimationFrame(tick); } }

  filters.addEventListener("click", (e) => {
    const b = (e.target as Element).closest("button");
    if (!b) return;
    chosen = b.getAttribute("aria-pressed") === "true" ? "" : b.dataset.group!;
    choose(chosen);
    named = null;
    retarget();
    for (const ball of balls) { if (ball.group === chosen) { ball.vy -= 750; ball.vx += (width / 2 - ball.x) * 1.2; } else ball.vy -= 120; }
    wake();
  });
  const point = (e: PointerEvent) => { const box = pit.getBoundingClientRect(); px = e.clientX - box.left; py = e.clientY - box.top; };
  pit.addEventListener("pointerdown", (e) => {
    const el = (e.target as Element).closest("li");
    if (!el) return;
    point(e);
    const ball = balls.find((b) => b.el === el)!;
    if (small) { named = ball; retarget(); }
    if (e.pointerType === "mouse") { grabbed = ball; e.preventDefault(); } else { ball.vy -= 900; ball.vx += (Math.random() - 0.5) * 700; }
    wake();
  });
  addEventListener("pointermove", (e) => {
    if (!visible) return;
    const [ox, oy] = [px, py];
    point(e); pvx = px - ox; pvy = py - oy;
    if (grabbed) return wake();
    // El ratón aparta las piezas al pasar deprisa.
    if (e.pointerType !== "mouse" || Math.hypot(pvx, pvy) < 9) return;
    let hit = false;
    for (const b of balls) if (Math.hypot(b.x - px, b.y - py) < b.r + 12) { b.vx += pvx * 14; b.vy += pvy * 14 - 60; hit = true; }
    if (hit) wake();
  }, { passive: true });
  addEventListener("pointerup", () => { if (grabbed) { grabbed.vx = pvx * 45; grabbed.vy = pvy * 45; grabbed = null; } });

  new ResizeObserver(size).observe(pit);
  size(); place();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }, { rootMargin: "20% 0px" }).observe(pit);
  // El margen de arriba es enorme para que solo cuente el borde de abajo: caen al bajar y se van al subir.
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !inside) place();
    inside = e.isIntersecting;
    wake();
  }, { rootMargin: "1000000px 0px -22% 0px" }).observe(pit);
}
