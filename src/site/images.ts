/** Imágenes de public/, cargadas en el build para saber qué versiones optimizadas existen. */
const files = new Set(
  Object.keys(import.meta.glob("/public/images/**/*.webp", { query: "?url" })).map((f) => f.replace("/public", "")),
);

const baseName = (url: string) => url.split("/").pop()!.replace(/\.\w+$/, "");

/** Usa las versiones WebP si existen; si no, la imagen que se haya puesto en el panel. */
export function projectImage(url: string) {
  const at = (w: number) => `/images/projects/${baseName(url)}-${w}.webp`;
  if (!files.has(at(800))) return { src: url };
  return {
    src: at(800),
    srcSet: [480, 800, 1200].map((w) => `${at(w)} ${w}w`).join(", "),
    sizes: "(min-width: 1180px) 540px, (min-width: 700px) 46vw, 92vw",
  };
}

export function testimonialImage({ initials, imageUrl }: { initials: string; imageUrl?: string }) {
  const optimized = `/images/testimonials/${initials}-144.webp`;
  return files.has(optimized) || !imageUrl ? optimized : imageUrl;
}
