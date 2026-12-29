import { clamp, scrub, still } from "./motion";

/** El dato recorre los cuatro servicios: al bajar la página o al pulsar el botón. */
export function setupFlow(root: HTMLElement, button: HTMLButtonElement) {
  const svg = root.querySelector("svg.flow-line")!, [rail, done] = svg.querySelectorAll("path");
  const packet = root.querySelector<HTMLElement>(".flow-packet")!, nodes = [...root.querySelectorAll<HTMLElement>("li")];
  let length = 0, stops: number[] = [], scrolled = still ? 1 : 0, sending = 0, follow = false;

  const show = (p: number, travelling: boolean) => {
    done.style.strokeDashoffset = String(1 - p);
    if (length) {
      const { x, y } = rail.getPointAtLength(p * length);
      packet.style.transform = `translate(${x}px,${y}px)`;
    }
    packet.classList.toggle("is-on", travelling || (p > 0.01 && p < 0.99));
    nodes.forEach((node, i) => {
      node.classList.toggle("is-done", p >= stops[i] - 0.01);
      node.classList.toggle("is-live", travelling ? Math.abs(p - stops[i]) < 0.09 : p >= stops[i] - 0.01);
    });
  };
  const measure = () => {
    const base = root.getBoundingClientRect();
    const points = nodes.map((n) => {
      const box = n.querySelector(".flow-art")!.getBoundingClientRect();
      return [box.left - base.left + box.width / 2, box.top - base.top + box.height / 2];
    });
    const flat = Math.abs(points[0][0] - points[3][0]) > 40;
    const path = points.map(([x, y], i) => {
      if (!i) return `M${x} ${y}`;
      const [a, b] = points[i - 1], m = flat ? (a + x) / 2 : (b + y) / 2;
      return flat ? `C${m} ${b} ${m} ${y} ${x} ${y}` : `C${a} ${m} ${x} ${m} ${x} ${y}`;
    }).join("");
    for (const p of [rail, done]) p.setAttribute("d", path);
    length = rail.getTotalLength();
    stops = points.map((_, i) => i / (points.length - 1));
    show(scrolled, false);
  };
  new ResizeObserver(measure).observe(root);

  if (!still) scrub(root, (box, vh) => {
    scrolled = clamp((vh * 0.78 - box.top) / Math.max(vh * 0.55, box.height * 0.8));
    if (!sending) show(scrolled, false);
  });

  for (const type of ["wheel", "touchmove", "keydown"]) addEventListener(type, () => { follow = false; }, { passive: true });

  button.addEventListener("click", () => {
    const label = button.querySelector("span")!;
    label.textContent = button.dataset.again!;
    cancelAnimationFrame(sending);
    follow = true;
    const start = performance.now();
    const run = (now: number) => {
      const t = clamp((now - start) / 4200);
      // Se para un momento en cada servicio.
      const step = Math.min(2.999, t * 3), i = Math.floor(step), f = clamp((step - i - 0.22) / 0.78);
      show((i + f * f * (3 - 2 * f)) / 3, true);
      // En una pantalla pequeña, la página acompaña al paquete para que no se salga por abajo.
      const below = packet.getBoundingClientRect().top - innerHeight * 0.55;
      if (follow && below > 0) scrollBy({ top: Math.ceil(below * 0.12), behavior: "instant" });
      if (t < 1) sending = requestAnimationFrame(run);
      else { sending = 0; show(1, true); setTimeout(() => { if (!sending) show(scrolled, false); }, 900); }
    };
    sending = requestAnimationFrame(run);
  });
}
