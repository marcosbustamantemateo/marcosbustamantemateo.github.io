export type Lang = "es" | "en";

export const SITE_URL = "https://www.marcosbustamantemateo.com";
export const EMAIL = "marcosbustamantemateo@gmail.com";
export const LINKEDIN = "https://www.linkedin.com/in/marcos-bustamante/";
export const GITHUB = "https://github.com/marcosbustamantemateo";

export const PATHS = {
  home: { es: "/", en: "/en/" },
  privacy: { es: "/privacidad/", en: "/en/privacy/" },
} as const;

export const CV_FILES = {
  es: "/cv/marcos-bustamante-cv-es.pdf",
  en: "/cv/marcos-bustamante-cv-en.pdf",
} as const;

/**
 * Dirección del script de Google que recibe el formulario (termina en /exec). Es pública: no es una clave.
 * Vacía, la web prepara el correo para que lo envíe quien escribe. Cómo instalarlo: google-apps-script/README.md
 */
export const LEADS_URL: string = "https://script.google.com/macros/s/AKfycbzjy2FUHAgRImE3sY176JjKSPRuED4hOsK17RLZubUF-1MB3quYihaVav7h2MTUXsiBjA/exec";
