/** Imágenes de public/, cargadas en el build para saber qué versiones optimizadas existen. */
const files = new Set(
  Object.keys(import.meta.glob("/public/images/**/*.webp", { query: "?url" })).map((f) => f.replace("/public", "")),
);

export function testimonialImage({ initials, imageUrl }: { initials: string; imageUrl?: string }) {
  const optimized = `/images/testimonials/${initials}-144.webp`;
  return files.has(optimized) || !imageUrl ? optimized : imageUrl;
}
