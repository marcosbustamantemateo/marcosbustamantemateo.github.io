import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { formatPeriod, parsePeriod } from "../src/site/period";

test("lee los periodos del panel", () => {
  assert.deepEqual(parsePeriod("10/2023 – Presente"), { start: 2023 * 12 + 9, end: null });
  assert.deepEqual(parsePeriod("01/2022 – 02/2023"), { start: 2022 * 12, end: 2023 * 12 + 1 });
  assert.throws(() => parsePeriod("hace tiempo"));
});

test("escribe los periodos en cada idioma", () => {
  const current = parsePeriod("10/2023 – Presente");
  assert.equal(formatPeriod(current, "es"), "oct 2023 – hoy");
  assert.equal(formatPeriod(current, "en"), "Oct 2023 – today");
});

test("el contenido no tiene caracteres rotos", () => {
  for (const file of readdirSync("src/data")) {
    assert.doesNotMatch(readFileSync(`src/data/${file}`, "utf8"), /Ã.|Â.|â€|\uFFFD/, file);
  }
});
