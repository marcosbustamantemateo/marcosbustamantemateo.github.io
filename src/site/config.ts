export type Lang = "es" | "en";

export const SITE_URL = "https://www.marcosbustamantemateo.com";
export const EMAIL = "marcosbustamantemateo@gmail.com";
export const LINKEDIN = "https://www.linkedin.com/in/marcos-bustamante/";
export const GITHUB = "https://github.com/marcosbustamantemateo";
export const SOURCE_CODE = `${GITHUB}/marcosbustamantemateo.github.io/tree/development`;

export const PATHS = {
  home: { es: "/", en: "/en/" },
  privacy: { es: "/privacidad/", en: "/en/privacy/" },
} as const;

export const CV_FILES = {
  es: "/cv/marcos-bustamante-cv-es.pdf",
  en: "/cv/marcos-bustamante-cv-en.pdf",
} as const;
