import { clamp, scrub, still } from "./motion";

/** Las filas se abren y se cierran; al bajar, una aguja recorre los años y va dibujando las barras. */
export function setupCareer(root: HTMLElement) {
  root.addEventListener("click", (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>("button[aria-controls]");
    if (!button) return;
    // Las demás se quedan como están: cerrar una de más arriba movería la que se acaba de tocar.
    button.setAttribute("aria-expanded", String(button.getAttribute("aria-expanded") !== "true"));
  });
  if (still) return;
  const board = root.querySelector<HTMLElement>(".board")!, label = root.querySelector<HTMLElement>(".playhead span")!;
  const first = Number(root.dataset.first), years = Number(root.dataset.years), done = 1 - (12 - new Date().getMonth() - 1) / 12 / years;
  scrub(board, (box, vh) => {
    // Llega a hoy con el tablero entero a la vista, también al venir desde el menú.
    const time = clamp((vh * 0.9 - box.top) / (vh * 0.5)) * done;
    board.style.setProperty("--t", time.toFixed(4));
    label.textContent = String(first + Math.min(years - 1, Math.floor(time * years)));
  });
}
