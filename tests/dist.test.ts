import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { gzipSync } from "node:zlib";

const SITE = "https://www.marcosbustamantemateo.com";
const PAGES = { "/": "es", "/en/": "en", "/privacidad/": "es", "/en/privacy/": "en" };
const html = (path: string) => readFileSync(`dist${path}index.html`, "utf8");
const attributes = (page: string, name: string) => [...page.matchAll(new RegExp(`\\s${name}="([^"]+)"`, "g"))].map((m) => m[1]);

for (const [path, lang] of Object.entries(PAGES)) {
  test(`${path} tiene lo que necesitan los buscadores`, () => {
    const page = html(path);
    assert.match(page, new RegExp(`<html[^>]+lang="${lang}"`));
    assert.equal(page.match(/<h1[ >]/g)?.length, 1);
    assert.ok(page.includes(`<link rel="canonical" href="${SITE}${path}"`));
    assert.equal(page.match(/hrefLang="(es|en|x-default)"[^>]*href="https/gi)?.length, 3);
    assert.ok(page.match(/<meta name="description" content="[^"]{50,170}"/));
    assert.ok(readFileSync("dist/sitemap.xml", "utf8").includes(`<loc>${SITE}${path}</loc>`));
  });
}

test("la portada lleva el contenido en el HTML y datos estructurados válidos", () => {
  const page = html("/");
  assert.ok(page.includes("Innovation Strategies") && page.includes("Ansotec"));
  const json = page.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)![1];
  assert.equal(JSON.parse(json)["@graph"][0]["@type"], "Person");
});

test("no hay enlaces internos ni archivos rotos", () => {
  for (const file of ["index.html", "en/index.html", "privacidad/index.html", "en/privacy/index.html", "404.html"]) {
    const page = readFileSync(`dist/${file}`, "utf8");
    const srcset = attributes(page, "srcSet").flatMap((s) => s.split(",").map((part) => part.trim().split(" ")[0]));
    for (const url of [...attributes(page, "href"), ...attributes(page, "src"), ...srcset]) {
      if (/^(https?|mailto):/.test(url)) continue;
      const [path, hash] = url.split("#");
      const target = path ? `dist${decodeURI(path)}${path.endsWith("/") ? "index.html" : ""}` : `dist/${file}`;
      assert.ok(existsSync(target), `${file}: falta ${url}`);
      if (hash) assert.ok(readFileSync(target, "utf8").includes(`id="${hash}"`), `${file}: no existe #${hash}`);
    }
  }
});

test("la política de seguridad no necesita excepciones", () => {
  const page = html("/");
  const policy = page.match(/Content-Security-Policy" content="([^"]+)"/i)![1];
  assert.ok(!policy.includes("unsafe-inline"));
  assert.doesNotMatch(page, /\sstyle="|<style|\son\w+="/);
});

test("la portada se mantiene ligera", () => {
  const page = html("/");
  const files = [...attributes(page, "src"), ...attributes(page, "href")].filter((u) => /^\/assets\/.+\.(js|css)$/.test(u));
  const bytes = [page, ...new Set(files)].reduce((sum, f) => sum + gzipSync(f === page ? page : readFileSync(`dist${f}`)).length, 0);
  assert.ok(bytes < 40_000, `HTML, CSS y JS suman ${bytes} bytes comprimidos`);
  assert.ok(statSync("dist/fonts/archivo.woff2").size < 60_000);
});

test("se publica lo que GitHub Pages necesita", () => {
  for (const file of ["CNAME", ".nojekyll", "robots.txt", "sitemap.xml"]) assert.ok(existsSync(`dist/${file}`), file);
});

test("cada enlace que se repetía está una sola vez, y los de contacto llevan icono", () => {
  for (const [path, privacy] of [["/", "/privacidad/"], ["/en/", "/en/privacy/"]]) {
    const page = html(path);
    assert.equal(page.split(`href="${privacy}"`).length - 1, 1);
    assert.doesNotMatch(page, /Ver el código|Hecho con|View the code|Built with/i);
    for (const link of page.match(/<a [^>]*href="(?:mailto:|https:\/\/www\.linkedin|https:\/\/github)[^]*?<\/a>/g)!) assert.match(link, /<svg/);
  }
});

test("cada opción del formulario enseña su icono en la caja", () => {
  const page = html("/");
  const css = readFileSync("src/site/site.css", "utf8");
  const kinds = [...page.matchAll(/<input[^>]+type="radio"[^>]*>/g)].map((m) => attributes(m[0], "value")[0]);
  assert.equal(kinds.length, 6);
  for (const kind of kinds) assert.ok(css.includes(`[data-kind="${kind}"] .p-sticker [data-kind="${kind}"]`), kind);
});
