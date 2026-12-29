import assert from "node:assert/strict";
import { test } from "node:test";
import { BATCHES, LIMITS, Mill } from "../src/client/mill";

/** Azar repetible, para que la prueba dé siempre lo mismo. */
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const run = (mill: Mill, seconds: number) => { for (let i = 0; i < seconds * 30; i++) mill.step(1 / 30); };

test("almazara: funciona con cualquier número de tolvas, líneas y depósitos", () => {
  for (let h = LIMITS.hoppers[0]; h <= LIMITS.hoppers[1]; h++) for (let l = LIMITS.lines[0]; l <= LIMITS.lines[1]; l++) for (let t = LIMITS.tanks[0]; t <= LIMITS.tanks[1]; t++) {
    const mill = new Mill(seeded(h * 100 + l * 10 + t));
    mill.set("hoppers", h); mill.set("lines", l); mill.set("tanks", t);
    run(mill, 120);
    const half = mill.shipped;
    run(mill, 120);
    assert.ok(half > 0 && mill.shipped > half, `se atasca con ${h}, ${l} y ${t}`);
    assert.ok(Math.abs(mill.oil / mill.pressed - 0.21) < 1e-6);
  }
});

test("almazara: no se mezclan variedades y cada depósito sabe de dónde viene su aceite", () => {
  const mill = new Mill(seeded(7)), varieties = new Map<number, number>();
  for (let i = 0; i < 30 * 200; i++) {
    mill.step(1 / 30);
    if (mill.truck?.load) varieties.set(mill.truck.load.id, mill.truck.load.variety);
    mill.tanks.forEach((tank, n) => {
      const { loads, hoppers, lines } = mill.trace(n);
      assert.ok(loads.length <= BATCHES && tank.level <= 1 + 1e-6);
      for (const id of loads) assert.equal(varieties.get(id), tank.variety);
      if (tank.oil > 0) assert.ok(loads.length && hoppers.length && lines.length);
    });
  }
});

test("almazara: quitar y poner piezas en marcha no la rompe", () => {
  const random = seeded(3), mill = new Mill(seeded(5));
  for (let i = 0; i < 400; i++) {
    const what = (["hoppers", "lines", "tanks"] as const)[Math.floor(random() * 3)];
    mill.set(what, 1 + Math.floor(random() * 6));
    run(mill, 1);
  }
  const before = mill.shipped;
  run(mill, 120);
  assert.ok(mill.shipped > before);
  assert.ok(mill.tanks.every((t) => t.level >= 0 && t.level <= 1 + 1e-6 && t.filling >= 0));
});
