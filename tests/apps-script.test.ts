import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";
import vm from "node:vm";

/** Ejecuta google-apps-script/Code.gs con unos servicios de Google de mentira. */
const code = readFileSync("google-apps-script/Code.gs", "utf8");
type Mail = { to: string; subject: string; body: string; htmlBody: string; replyTo: string };
type Row = unknown[];
let sheets: Record<string, Row[]>, mails: Mail[], contacts: { names: { givenName: string }[] }[], known: string[], telegram: { url: string; text: string }[], triggers: string[], created: string[], standalone: boolean;
let broken: Set<string>, props: Record<string, string>, cache: Map<string, string>;
let run: (fn: string) => void, post: (body: unknown) => { ok: boolean; error?: string };

beforeEach(() => {
  sheets = {}; mails = []; contacts = []; known = []; telegram = []; triggers = []; created = []; standalone = false; broken = new Set(); cache = new Map();
  props = { AVISAR_A: "yo@example.com", LIBRO: "libro1" };
  const fail = (what: string) => { if (broken.has(what)) throw new Error(what); };
  // Lo que solo da aspecto se acepta y se ignora; los valores sí se comprueban.
  const look = (base: object): object => new Proxy(base, { get: (o, k) => Reflect.get(o, k) ?? (() => look({})) });
  const plain = (v: unknown) => (typeof v === "string" ? v.replace(/^'/, "") : v);
  const tab = (data: Row[]) => look({
    appendRow: (r: Row) => data.push(r), getLastRow: () => data.length, getMaxRows: () => 1000, getBandings: () => [], getFilter: () => ({}),
    getDataRange: () => ({ getValues: () => data.map((r) => r.map(plain)) }),
    getRange: (r: number, c: number, n = 1, m = 1) => look({
      getValues: () => data.slice(r - 1, r - 1 + n).map((x) => x.slice(c - 1, c - 1 + m).map(plain)),
      setValues: (v: Row[]) => { v.forEach((x, i) => { const row = (data[r - 1 + i] ??= []); x.forEach((y, j) => { row[c - 1 + j] = y; }); }); return look({}); },
    }),
  });
  const book = {
    getId: () => "libro1",
    getSheetByName: (n: string) => { fail("hoja"); return sheets[n] ? tab(sheets[n]) : null; },
    insertSheet: (n: string) => tab((sheets[n] = [])),
  };
  const ctx = vm.createContext({
    console: { error() {} }, Logger: { log() {} }, Session: { getEffectiveUser: () => ({ getEmail: () => "cuenta@example.com" }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k: string) => props[k] ?? null, setProperty: (k: string, v: string) => { props[k] = v; } }) },
    SpreadsheetApp: { WrapStrategy: {}, BandingTheme: {}, newDataValidation: () => look({}), newConditionalFormatRule: () => look({}), getActiveSpreadsheet: () => (standalone ? null : book), create: (name: string) => { created.push(name); return book; }, openById: () => book, flush() {} },
    UrlFetchApp: { fetch: (url: string, o: { payload: string }) => { if (broken.has("red")) throw new Error(url); telegram.push({ url, text: JSON.parse(o.payload).text }); return { getContentText: () => '{"ok":true,"result":{}}' }; } },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: (k: string) => cache.get(k) ?? null, put: (k: string, v: string) => cache.set(k, v), remove: (k: string) => cache.delete(k) }) },
    Utilities: { base64Encode: String, computeDigest: (_: unknown, s: string) => s, DigestAlgorithm: {}, Charset: {}, formatDate: (d: Date, _z: string, f: string) => d.toISOString().slice(0, f.length).replace("T", " ") },
    MailApp: { sendEmail: (m: Mail) => { fail("correo"); mails.push(m); } },
    People: { People: {
      Connections: { list() {} },
      searchContacts: ({ query }: { query: string }) => { fail("contacto"); return { results: known.filter((k) => k === query.toLowerCase()).map((value) => ({ person: { emailAddresses: [{ value }] } })) }; },
      createContact: (p: (typeof contacts)[0]) => contacts.push(p),
    } },
    ScriptApp: { getProjectTriggers: () => [], newTrigger: (n: string) => { triggers.push(n); return look({}); } },
    ContentService: { MimeType: {}, createTextOutput: (s: string) => ({ setMimeType: () => s }) },
  });
  vm.runInContext(code, ctx);
  run = (fn) => { vm.runInContext(`${fn}()`, ctx); };
  post = (b) => { ctx.e = { postData: { contents: typeof b === "string" ? b : JSON.stringify(b) } }; return JSON.parse(vm.runInContext("doPost(e)", ctx)); };
});

const lead = { kind: "api", name: "Eva", email: "Eva@empresa.com", message: "Necesito una API", lang: "es", website: "", seconds: 20 };

test("script: apunta la fila, crea el contacto, avisa y contesta", () => {
  assert.deepEqual(post(lead), { ok: true });
  assert.deepEqual([...sheets.Leads[0]].slice(0, 3), ["Fecha", "Estado", "Nombre"]);
  assert.deepEqual([...sheets.Leads[1]].slice(1), ["Nueva", "Eva", "Eva@empresa.com", "Una API", "Necesito una API", "Español", "Creado", ""]);
  assert.equal(contacts[0].names[0].givenName, "Eva");
  assert.deepEqual(mails.map((m) => [m.to, m.replyTo]), [["yo@example.com", "Eva@empresa.com"], ["Eva@empresa.com", "yo@example.com"]]);
  assert.equal(telegram.length, 0);
});

test("script: la respuesta usa el idioma y la pestaña Plantillas, y vuelve al texto de partida si se borra", () => {
  post({ ...lead, lang: "en" });
  assert.equal(mails[1].subject, "I have received your message");
  sheets.Plantillas[1][1] = "¡Hola!"; sheets.Plantillas[1][3] = "";
  post({ ...lead, email: "otra@empresa.com" });
  assert.equal(mails[3].subject, "¡Hola!");
  assert.match(mails[3].body, /Gracias por escribirme/);
});

test("script: rechaza lo que no cuadra sin tocar nada", () => {
  for (const bad of [{ ...lead, kind: "constructor" }, { ...lead, name: "" }, { ...lead, email: "a@b.com,c@d.com" }, { ...lead, email: { x: 1 } }, { ...lead, message: "corto" }, null, "{", "x".repeat(20_001)]) assert.equal(post(bad).ok, false);
  assert.equal(post({ ...lead, seconds: 1 }).error, "rapido");
  assert.equal(post({ ...lead, seconds: undefined }).error, "rapido");
  assert.deepEqual(post({ ...lead, website: "spam" }), { ok: true });
  assert.equal(mails.length, 0);
  assert.equal(sheets.Leads, undefined);
});

test("script: nada de lo escrito se ejecuta, y la respuesta no lo repite", () => {
  post({ ...lead, name: "=IMPORTXML(1)", message: "<script>x</script>\nhola", email: "a'b@empresa.com" });
  assert.equal(sheets.Leads[1][2], "'=IMPORTXML(1)");
  assert.match(mails[0].htmlBody, /&lt;script&gt;x&lt;\/script&gt;<br>hola/);
  assert.doesNotMatch(mails[0].htmlBody, /<script/);
  assert.doesNotMatch(mails[1].htmlBody + mails[1].body, /IMPORTXML|hola|script/);
});

test("script: frena repetidos y avalanchas", () => {
  assert.ok(post(lead).ok && post(lead).ok);
  assert.equal(sheets.Leads.length, 2);
  post({ ...lead, message: "Otra cosa distinta" });
  assert.equal(mails.filter((m) => m.to === lead.email).length, 1);
  for (let i = 0; i < 13; i++) assert.ok(post({ ...lead, email: `p${i}@empresa.com` }).ok);
  assert.equal(post({ ...lead, email: "tarde@empresa.com" }).error, "limite");
  for (let h = 0; h < 10; h++) { cache.clear(); for (let i = 0; i < 15; i++) post({ ...lead, email: `h${h}-${i}@empresa.com` }); }
  assert.equal(sheets.Leads.length - 1, 50);
  assert.equal(mails.filter((m) => m.to !== "yo@example.com").length, 40);
});

test("script: si un paso falla, los demás siguen y queda anotado", () => {
  broken.add("contacto");
  assert.deepEqual(post(lead), { ok: true });
  assert.deepEqual([...sheets.Leads[1]].slice(7), ["No", "Falló: contacto"]);
  assert.match(mails[0].body, /ha fallado: contacto/);
});

test("script: solo dice que ha llegado si ha quedado en algún sitio, y deja reintentar", () => {
  broken.add("hoja"); broken.add("correo");
  assert.deepEqual(post(lead), { ok: false, error: "aviso" });
  broken.clear();
  assert.deepEqual(post(lead), { ok: true });
  assert.equal(sheets.Leads.length, 2);
});

test("script: Telegram es opcional y su clave no sale en los errores", () => {
  props.TELEGRAM_TOKEN = "clave-del-bot"; props.TELEGRAM_CHAT = "7";
  post(lead);
  assert.match(telegram[0].text, /Una API[^]*Eva@empresa\.com/);
  broken.add("red");
  post({ ...lead, message: "Segundo mensaje" });
  assert.doesNotMatch(JSON.stringify(sheets) + JSON.stringify(mails), /clave-del-bot/);
});

test("script: no duplica contactos", () => {
  known = ["eva@empresa.com"];
  post(lead);
  assert.equal(contacts.length, 0);
  assert.equal(sheets.Leads[1][7], "Ya existía");
});

test("script: cada mañana recuerda solo lo que lleva más de un día sin responder", () => {
  run("configurar");
  assert.deepEqual(triggers, ["recordar"]);
  run("recordar");
  assert.equal(mails.length, 0);
  post(lead);
  mails.length = 0;
  run("recordar");
  assert.equal(mails.length, 0);
  sheets.Leads[1][0] = new Date(Date.now() - 2 * 86_400_000);
  run("recordar");
  assert.match(mails[0].subject, /1 lead sin responder/);
  sheets.Leads[1][1] = "Respondida";
  run("recordar");
  assert.equal(mails.length, 1);
});

test("script: si no está dentro de una hoja, crea la suya una sola vez", () => {
  standalone = true;
  delete props.LIBRO;
  run("configurar");
  run("configurar");
  assert.deepEqual(created, ["Portfolio: leads"]);
  assert.deepEqual(post(lead), { ok: true });
  assert.equal(sheets.Leads.length, 2);
});
