import { clamp, scrub, still } from "./motion";

/** Las filas se abren y se cierran; al bajar, una aguja recorre los años y va dibujando las barras. */
export function setupCareer(root: HTMLElement) {
  root.addEventListener("click", (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>("button[aria-controls]");
    if (!button) return;
    const open = button.getAttribute("aria-expanded") !== "true";
    for (const other of root.querySelectorAll("button[aria-controls]")) other.setAttribute("aria-expanded", String(open && other === button));
  });
  if (still) return;
  const board = root.querySelector<HTMLElement>(".board")!, label = root.querySelector<HTMLElement>(".playhead span")!;
  const first = Number(root.dataset.first), years = Number(root.dataset.years), done = 1 - (12 - new Date().getMonth() - 1) / 12 / years;
  scrub(board, (box, vh) => {
    // Mide con la altura de las filas cerradas: abrir una no mueve la aguja.
    const time = clamp((vh * 0.8 - box.top) / (vh * 0.75)) * done;
    board.style.setProperty("--t", time.toFixed(4));
    label.textContent = String(first + Math.min(years - 1, Math.floor(time * years)));
  });
}
