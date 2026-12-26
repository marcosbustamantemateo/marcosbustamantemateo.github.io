import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildWrite, validate } from "../src/client/contact";

const good = { name: "Ana", email: "ana@empresa.com", message: "Necesito una API en .NET" };

test("acepta un mensaje correcto", () => {
  assert.deepEqual(validate(good), []);
});

test("señala cada campo que falla", () => {
  assert.deepEqual(validate({ name: "A", email: "ana@empresa", message: "corto" }), ["name", "email", "message"]);
  assert.deepEqual(validate({ ...good, email: "ana empresa@x.com" }), ["email"]);
});

test("envía justo los campos que admiten las reglas de Firestore", () => {
  const [write] = buildWrite("demo", "abc", good).writes;
  const sent = [...Object.keys(write.update.fields), ...write.updateTransforms.map((t) => t.fieldPath)].sort();
  const rules = readFileSync("firestore.rules", "utf8");
  const allowed = rules.match(/hasOnly\(\[(.+?)\]\)/)![1].split(",").map((s) => s.trim().replace(/'/g, "")).sort();
  assert.deepEqual(sent, allowed);
  assert.equal(write.currentDocument.exists, false);
});
