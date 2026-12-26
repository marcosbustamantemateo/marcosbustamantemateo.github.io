import { setupConsent, track } from "./analytics";
import { setupContactForm } from "./contact";

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;

setupConsent(byId("cookies")!, byId("cookies-change")!);

const form = byId<HTMLFormElement>("contact-form");
if (form) setupContactForm(form, () => track("contact_form_sent"));

document.addEventListener("click", (event) => {
  const link = (event.target as HTMLElement).closest<HTMLElement>("[data-track]");
  if (link) track(link.dataset.track!, link.dataset.trackId);
});

// Menú de móvil: se cierra al elegir una sección, al tocar fuera o con Escape.
const menu = document.querySelector<HTMLDetailsElement>(".nav-small")!;
document.addEventListener("click", (event) => {
  const target = event.target as HTMLElement;
  if (menu.open && (!menu.contains(target) || target.closest("a"))) menu.open = false;
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.open) {
    menu.open = false;
    menu.querySelector("summary")!.focus();
  }
});

const share = byId<HTMLButtonElement>("share")!;
share.hidden = !(navigator.share || navigator.clipboard);
share.addEventListener("click", async () => {
  const data = { title: document.title, url: location.origin + location.pathname };
  track("share_click");
  try {
    if (navigator.share) return await navigator.share(data);
    await navigator.clipboard.writeText(data.url);
    const label = share.textContent;
    share.textContent = share.dataset.copied!;
    setTimeout(() => (share.textContent = label), 2500);
  } catch {
    // La persona ha cerrado el diálogo de compartir.
  }
});
