/**
 * Genera, a partir de src/data, los CV en PDF, las imágenes para redes y los iconos.
 * Ejecútalo cuando cambie el contenido y sube los archivos resultantes. Compila antes: la fábrica se fotografía de dist.
 *
 * Necesita Chrome. Si no lo encuentra, indica su ruta en CHROME_PATH.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { createServer, preview } from "vite";

const root = path.resolve(import.meta.dirname, "..");
const server = await createServer({
  configFile: false,
  root,
  resolve: { alias: { "@": path.join(root, "src") } },
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
  logLevel: "error",
});
const { cvBody, ogText } = await server.ssrLoadModule("/src/site/Cv.tsx");
const { markSvg, tinySvg } = await server.ssrLoadModule("/src/site/Logo.tsx");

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

/** La fábrica de la portada, a medio funcionar y con el fondo transparente. */
async function factoryPicture() {
  const site = await preview({ root, preview: { host: "127.0.0.1", port: 4179 } });
  const home = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await home.goto("http://127.0.0.1:4179/");
  await home.waitForSelector(".is-ready");
  await home.waitForTimeout(16_000);
  const picture = await home.evaluate(() => document.querySelector<HTMLCanvasElement>(".plant canvas")!.toDataURL());
  await home.close();
  await site.close();
  return picture;
}
const factory = await factoryPicture();

/** El CV se genera sin servidor: los iconos y los logotipos van dentro. */
const cvStyle = readFileSync(path.join(root, "src/site/cv.css"), "utf8");
const icons = readFileSync(publicFile("images/tech.svg"), "utf8").replace("<svg ", '<svg style="display:none" ');
const embed = (body: string) => icons + body
  .replaceAll("/images/tech.svg#", "#")
  .replace(/src="(\/images\/[^"]+\.webp)"/g, (_, src: string) => `src="data:image/webp;base64,${readFileSync(publicFile(src)).toString("base64")}"`)
  .replace('src="factory"', `src="${factorySmall}"`);
await page.setContent(`<img src="${factory}">`);
const factorySmall = await page.evaluate(async () => {
  const image = document.querySelector("img")!, canvas = document.createElement("canvas");
  await image.decode();
  canvas.width = 1500; canvas.height = Math.round((1500 * image.naturalHeight) / image.naturalWidth);
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL();
});
const badge = readFileSync(publicFile("images/logo.svg"), "utf8");

for (const lang of ["es", "en"]) {
  await show(html(cvStyle, embed(cvBody(lang)), "CV Marcos Bustamante", lang));
  // Cada hoja es una página cerrada: si el contenido crece y no cabe, mejor enterarse aquí.
  const spare = await page.evaluate(() => [...document.querySelectorAll(".page")].map((p) =>
    Math.round(p.getBoundingClientRect().bottom - Math.max(...[...p.querySelectorAll("[data-end]")].map((e) => e.getBoundingClientRect().bottom)))));
  console.log(`CV ${lang}: sobran ${spare.join(" y ")} px`);
  if (spare.some((s) => s < 0)) throw new Error(`El CV en ${lang} no cabe en sus páginas.`);
  await page.pdf({ path: publicFile(`cv/marcos-bustamante-cv-${lang}.pdf`), preferCSSPageSize: true, printBackground: true, tagged: true });

  const { name, title } = ogText(lang);
  await page.setViewportSize({ width: 1200, height: 630 });
  await show(html(
    `body { margin: 0; position: relative; height: 630px; overflow: hidden; background: #ffc21a; color: #171437; font-family: Archivo }
     h1 { position: absolute; margin: 0; left: 64px; top: 52px; font-size: 118px; font-stretch: 125%; font-weight: 800; letter-spacing: -.05em; line-height: .88 }
     h2 { position: absolute; left: 70px; top: 272px; margin: 0; width: 480px; font-size: 34px; font-weight: 700; line-height: 1.15; text-wrap: balance }
     img { position: absolute; right: -30px; bottom: 6px; width: 940px }
     svg { position: absolute; right: 56px; top: 48px; width: 190px }
     div { position: absolute; inset: auto 0 0; height: 30px; background: repeating-linear-gradient(-45deg, #171437 0 24px, #fff 24px 48px); border-top: 4px solid #171437 }`,
    `<img src="${factory}"><h1>${name.replace(" ", "<br>")}</h1><h2>${title}</h2>${badge}<div></div>`,
  ));
  await page.screenshot({ path: publicFile(`images/og-${lang}.png`) });
}

async function icon(size: number) {
  await page.setViewportSize({ width: size, height: size });
  const tiny = size < 64;
  await show(html(
    `body { margin: 0; height: ${size}px; display: grid; place-items: center; background: ${tiny ? "transparent" : "#ffc21a"} } svg { width: ${size * (tiny ? 1 : 0.84)}px; height: ${size * (tiny ? 1 : 0.84)}px }`,
    `<svg viewBox="0 0 200 200">${tiny ? tinySvg : markSvg}</svg>`,
  ));
  return page.screenshot({ omitBackground: tiny });
}
await page.setViewportSize({ width: 600, height: 600 });
await show(html("body { margin: 0 } svg { display: block }", badge));
await page.screenshot({ path: publicFile("images/logo.png"), omitBackground: true });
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
