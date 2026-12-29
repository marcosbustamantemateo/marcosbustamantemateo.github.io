/**
 * Animaciones de scroll. Todas van y vuelven: lo que entra por la izquierda al bajar
 * sale por la izquierda al subir, y vuelve a entrar la próxima vez que se baja.
 */
export const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** Llama con el avance (0 a 1) mientras el elemento está cerca de la pantalla. */
type Scrub = { el: Element; near: boolean; run: (box: DOMRect, vh: number) => void };
const scrubs: Scrub[] = [];
let queued = false;

function update() {
  queued = false;
  const vh = innerHeight;
  // Primero se mide todo y después se escribe, para no recalcular la página varias veces.
  const boxes = scrubs.filter((s) => s.near).map((s) => [s, s.el.getBoundingClientRect()] as const);
  reveal();
  for (const [s, box] of boxes) s.run(box, vh);
}
export const requestUpdate = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };

const near = new IntersectionObserver((entries) => {
  for (const e of entries) for (const s of scrubs) if (s.el === e.target) s.near = e.isIntersecting;
  requestUpdate();
}, { rootMargin: "30% 0px" });

export function scrub(el: Element, run: Scrub["run"]) {
  scrubs.push({ el, near: true, run });
  near.observe(el);
  requestUpdate();
}

/** Altura en la página sin contar los desplazamientos de la animación: así el punto de entrada y el de salida son el mismo. */
function topOf(el: HTMLElement) {
  let top = 0;
  for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) top += node.offsetTop;
  return top;
}

const reveals: HTMLElement[] = [];
/** Lo que queda por debajo está fuera; lo que ya se ha pasado sigue puesto, también tras saltar con un enlace. */
function reveal() {
  const line = scrollY + innerHeight * 0.88;
  const tops = reveals.map(topOf);
  // Al final de la página ya no se puede bajar más: entra todo.
  const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  reveals.forEach((el, i) => el.toggleAttribute("data-off", !end && tops[i] > line));
}

/** Cuenta hacia arriba al entrar y vuelve a cero al salir por abajo. */
function counters() {
  for (const el of document.querySelectorAll<HTMLElement>("[data-count]")) {
    const [, digits, rest] = el.textContent!.match(/^(\d+)(.*)$/) ?? [];
    if (!digits) continue;
    scrub(el, (box, vh) => { el.textContent = Math.round(Number(digits) * clamp((vh * 0.97 - box.top) / (vh * 0.3))) + rest; });
  }
}

export function setupMotion() {
  addEventListener("scroll", requestUpdate, { passive: true });
  addEventListener("resize", requestUpdate);
  if (still) return;
  reveals.push(...document.querySelectorAll<HTMLElement>("[data-r]"));
  reveal();
  counters();
  // El anillo del logo gira con la página, y al subir gira al revés.
  const mark = document.querySelector<HTMLElement>(".mark");
  if (mark) scrub(mark, () => mark.style.setProperty("--spin", `${(scrollY / 8) % 360}deg`));

  for (const el of document.querySelectorAll<HTMLElement>("[data-words]")) {
    const words = [...el.children] as HTMLElement[];
    scrub(el, (box, vh) => {
      const lit = clamp((vh * 0.88 - box.top) / (box.height + vh * 0.32)) * words.length;
      words.forEach((w, i) => w.classList.toggle("is-lit", i < lit));
    });
  }
  for (const el of document.querySelectorAll<HTMLElement>("[data-scrub]")) {
    const enter = el.dataset.scrub === "enter";
    scrub(el, (box, vh) => el.style.setProperty("--p", clamp(enter ? (vh - box.top) / (box.height * 1.35) : (vh - box.top) / (vh + box.height)).toFixed(4)));
  }

  // Cinta de proyectos: la página se queda quieta mientras la cinta avanza en horizontal.
  const belt = document.querySelector<HTMLElement>("[data-belt]");
  if (belt) {
    const items = belt.querySelector<HTMLElement>(".belt-items")!;
    let travel = 0;
    const measure = () => {
      belt.classList.toggle("is-pinned", innerHeight >= 600);
      travel = belt.classList.contains("is-pinned") ? items.scrollWidth - document.documentElement.clientWidth : 0;
      belt.style.setProperty("--travel", `${Math.max(0, travel)}px`);
      requestUpdate();
    };
    scrub(belt, (box, vh) => {
      if (!travel) return;
      const x = clamp(-box.top / Math.max(1, box.height - vh)) * travel;
      items.style.transform = `translate3d(${-x}px,0,0)`;
      belt.style.setProperty("--turn", `${-x / 14}rad`);
    });
    // Con el teclado, la cinta va hasta el proyecto que tiene el foco.
    items.addEventListener("focusin", (e) => {
      if (!travel || !(e.target as Element).matches(":focus-visible")) return;
      const card = (e.target as Element).closest<HTMLElement>("li")!;
      items.parentElement!.scrollLeft = 0;
      const wanted = clamp(card.offsetLeft - 40, 0, travel) / travel;
      scrollTo({ top: belt.offsetTop + wanted * (belt.offsetHeight - innerHeight), behavior: "instant" });
    });
    addEventListener("resize", measure);
    new ResizeObserver(measure).observe(items);
    measure();
  }
}
