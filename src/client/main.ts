import { setupConsent, track } from "./analytics";
import { setupCareer } from "./career";
import { setupFlow } from "./flow";
import { setupMotion } from "./motion";
import { setupPit } from "./pit";

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;
const find = <T extends HTMLElement>(q: string) => document.querySelector<T>(q);

document.documentElement.classList.add("js");
setupConsent(byId("cookies")!, byId("cookies-change")!);

const plant = find("[data-plant]");
if (plant) void import("./factory").then(({ setupFactory }) => setupFactory(plant));
/** Las maquetas y el formulario se cargan cuando falta poco para verlos. */
function whenNear(el: HTMLElement | null, load: (el: HTMLElement) => void) {
  if (!el) return;
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); load(el); } }, { rootMargin: "120% 0px" });
  near.observe(el);
}
whenNear(find("[data-mill]"), (el) => void import("./almazara").then(({ setupMill }) => setupMill(el)));
whenNear(find("[data-extrusion]"), (el) => void import("./extrusora").then(({ setupExtrusion }) => setupExtrusion(el)));

setupMotion();
const career = byId("experience");
if (career) setupCareer(career);
const flow = find(".flow");
if (flow) setupFlow(flow, byId<HTMLButtonElement>("flow-run")!);
const pit = find(".pit");
if (pit) setupPit(pit, find(".pit-filters")!);
whenNear(byId("contact-form"), (el) => void import("./contact").then(({ setupContactForm }) => setupContactForm(el as HTMLFormElement, () => track("contact_form_sent"))));

document.addEventListener("click", (event) => {
  const link = (event.target as HTMLElement).closest<HTMLElement>("[data-track]");
  if (link) track(link.dataset.track!, link.dataset.trackId);
});

// El menú marca la sección que se está viendo.
const links = [...document.querySelectorAll<HTMLAnchorElement>('.nav a[href^="#"]')];
if (links.length) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const link = links.find((a) => a.hash === `#${e.target.id}`)!;
      if (e.isIntersecting) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
  }, { rootMargin: "-50% 0px -50% 0px" });
  for (const a of links) io.observe(document.querySelector(a.hash)!);
}

// Compañeros: se toca una cara y se lee lo que dice.
const faces = find(".faces");
faces?.addEventListener("click", (event) => {
  const button = (event.target as Element).closest("button");
  if (!button) return;
  for (const other of faces.querySelectorAll("button")) {
    other.setAttribute("aria-pressed", String(other === button));
    byId(other.getAttribute("aria-controls")!)!.dataset.voice = other === button ? "on" : "off";
  }
});

for (const button of document.querySelectorAll<HTMLButtonElement>("[data-copy]")) {
  button.hidden = !navigator.clipboard;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy!);
      button.classList.add("is-done");
      setTimeout(() => button.classList.remove("is-done"), 1800);
    } catch {
      // Sin permiso para copiar: la dirección está a la vista.
    }
  });
}

const share = byId<HTMLButtonElement>("share")!;
share.hidden = !(navigator.share || navigator.clipboard);
share.addEventListener("click", async () => {
  const data = { title: document.title, url: location.origin + location.pathname };
  track("share_click");
  try {
    if (navigator.share) return await navigator.share(data);
    await navigator.clipboard.writeText(data.url);
    share.classList.add("is-done");
    setTimeout(() => share.classList.remove("is-done"), 1800);
  } catch {
    // La persona ha cerrado el diálogo de compartir.
  }
});
