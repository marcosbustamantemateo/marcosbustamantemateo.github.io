/**
 * Genera, a partir de src/data, los CV en PDF, las imágenes para redes y los iconos.
 * Ejecútalo cuando cambie el contenido y sube los archivos resultantes.
 *
 * Necesita Chrome. Si no lo encuentra, indica su ruta en CHROME_PATH.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { createServer } from "vite";

const root = path.resolve(import.meta.dirname, "..");
const server = await createServer({
  configFile: false,
  root,
  resolve: { alias: { "@": path.join(root, "src") } },
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
  logLevel: "error",
});
const { cvBody, cvStyle, ogText } = await server.ssrLoadModule("/src/site/Cv.tsx");

const font = readFileSync(path.join(root, "public/fonts/archivo.woff2")).toString("base64");
const html = (style: string, body: string, title = "", lang = "es") => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${title}</title><style>
  @font-face { font-family: Archivo; font-weight: 400 800; font-stretch: 100% 125%; src: url(data:font/woff2;base64,${font}) }
  ${style}</style></head><body>${body}</body></html>`;

const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" },
);
const page = await browser.newPage();
const show = async (content: string) => {
  await page.setContent(content);
  await page.evaluate(() => document.fonts.ready);
};
const publicFile = (name: string) => path.join(root, "public", name);
mkdirSync(publicFile("cv"), { recursive: true });

for (const lang of ["es", "en"]) {
  await show(html(cvStyle, cvBody(lang), "CV Marcos Bustamante", lang));
  await page.pdf({ path: publicFile(`cv/marcos-bustamante-cv-${lang}.pdf`), preferCSSPageSize: true, tagged: true });

  const { name, title, subtitle } = ogText(lang);
  await page.setViewportSize({ width: 1200, height: 630 });
  await show(html(
    `body { margin: 0; padding: 84px 80px; height: 630px; box-sizing: border-box; background: #0f222d; color: #eaf2f4; font-family: Archivo }
     h1 { margin: 0; font-size: 98px; font-stretch: 125%; font-weight: 800; letter-spacing: -.035em; line-height: 1 }
     h2 { margin: 26px 0 0; font-size: 42px; font-weight: 500; color: #a9c0ca } p { margin: 34px 0 0; font-size: 34px; line-height: 1.4; max-width: 900px }
     svg { position: absolute; left: 0; bottom: 0 }`,
    `<h1>${name}</h1><h2>${title}</h2><p>${subtitle}</p>
     <svg width="1200" height="64"><path fill="#45c7f4" d="M80 42h240v22H80zM330 42h130v22H330zM460 28h110v36H460zM570 14h80v50h-80z"/><path fill="#4fe0a0" d="M660 14h540v50H660z"/></svg>`,
  ));
  await page.screenshot({ path: publicFile(`images/og-${lang}.png`) });
}

async function icon(size: number) {
  await page.setViewportSize({ width: size, height: size });
  await show(html(
    `body { margin: 0; height: ${size}px; display: grid; place-items: center; background: #0f222d; color: #eaf2f4; font: 800 ${size * 0.4}px/1 Archivo; font-stretch: 125%; letter-spacing: -.05em }`,
    "MB",
  ));
  return page.screenshot();
}
writeFileSync(publicFile("images/icon-192.png"), await icon(192));
writeFileSync(publicFile("images/icon-512.png"), await icon(512));
writeFileSync(publicFile("images/apple-touch-icon.png"), await icon(180));

// Un .ico moderno es una cabecera de 22 bytes seguida del PNG.
const png = await icon(32);
const header = Buffer.alloc(22);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(1, 4);
header.writeUInt8(32, 6);
header.writeUInt8(32, 7);
header.writeUInt16LE(1, 10);
header.writeUInt16LE(32, 12);
header.writeUInt32LE(png.length, 14);
header.writeUInt32LE(22, 18);
writeFileSync(publicFile("favicon.ico"), Buffer.concat([header, png]));

await browser.close();
await server.close();
