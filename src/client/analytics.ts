/** Google Analytics, solo tras aceptar las cookies. */
const GA_ID = "G-L8QWCNC52H";
const KEY = "analytics-consent";

type Consent = "yes" | "no";
declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

let loaded = false;

function gtag(..._args: unknown[]) {
  // gtag.js solo entiende el objeto `arguments`, no un array.
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer ??= []).push(arguments);
}

function load() {
  if (loaded) return;
  loaded = true;
  gtag("js", new Date());
  gtag("config", GA_ID);
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.append(script);
}

/** Nombres de parámetro que ya usan los informes de Google Analytics. */
const PARAMS: Record<string, string> = {
  project_click: "project_name",
  contact_click: "contact_type",
  language_click: "selected_language",
};

export function track(event: string, value?: string) {
  if (loaded) gtag("event", event, value ? { [PARAMS[event] ?? "value_name"]: value } : {});
}

function removeCookies() {
  const domain = location.hostname.replace(/^www\./, "");
  for (const cookie of document.cookie.split("; ")) {
    const name = cookie.split("=")[0];
    if (name.startsWith("_ga")) {
      document.cookie = `${name}=; max-age=0; path=/`;
      document.cookie = `${name}=; max-age=0; path=/; domain=.${domain}`;
    }
  }
}

function readConsent() {
  try {
    return localStorage.getItem(KEY) as Consent | null;
  } catch {
    return null; // Almacenamiento bloqueado por el navegador.
  }
}

export function setupConsent(banner: HTMLElement, reopen: HTMLElement) {
  const consent = readConsent();
  if (consent === "yes") load();
  // La primera pantalla se ve entera: se pregunta al empezar a bajar. Hasta entonces no se mide nada.
  const ask = () => {
    if (scrollY < innerHeight * 0.35) return;
    removeEventListener("scroll", ask);
    if (reopen.hidden) banner.hidden = false;
  };
  if (consent === null) { addEventListener("scroll", ask, { passive: true }); ask(); }
  reopen.hidden = consent === null;

  banner.addEventListener("click", (event) => {
    const choice = (event.target as HTMLElement).dataset.consent as Consent | undefined;
    if (!choice) return;
    try {
      localStorage.setItem(KEY, choice);
    } catch {
      // Sin almacenamiento, la decisión vale para esta visita.
    }
    banner.hidden = true;
    reopen.hidden = false;
    if (choice === "yes") load();
    else {
      removeCookies();
      // Un script ya cargado no se puede retirar: se recarga la página sin él.
      if (loaded) location.reload();
    }
  });

  reopen.addEventListener("click", () => {
    banner.hidden = false;
    banner.querySelector("button")!.focus();
  });
}
