import assert from "node:assert/strict";
import { test } from "node:test";
import { mailLinks, validate } from "../src/client/contact";

const good = { kind: "api", name: "Ana", email: "ana@empresa.com", message: "Necesito una API en .NET" };

test("acepta un pedido correcto", () => {
  assert.deepEqual(validate(good), []);
});

test("señala cada campo que falla", () => {
  assert.deepEqual(validate({ kind: "", name: "A", email: "ana@empresa", message: "corto" }), ["kind", "name", "email", "message"]);
  assert.deepEqual(validate({ ...good, email: "ana empresa@x.com" }), ["email"]);
  assert.deepEqual(validate({ ...good, email: "ana@x.com,otra@x.com" }), ["email"]);
});

test("el correo de reserva lleva el mensaje entero, sin que nada se cuele en la dirección", () => {
  const { gmail, mail } = mailLinks("yo@x.com", "Pedido: Una API", { ...good, message: "a&bcc=otro@x.com\nñ" });
  assert.equal(new URL(gmail).searchParams.get("body"), "a&bcc=otro@x.com\nñ\n\nAna\nana@empresa.com");
  assert.equal(new URL(mail).searchParams.get("bcc"), null);
});
