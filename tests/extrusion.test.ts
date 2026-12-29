import assert from "node:assert/strict";
import { test } from "node:test";
import { EXTRUSION_LIMITS, Extrusion, PALLET } from "../src/client/extrusion";

const run = (line: Extrusion, seconds: number) => { for (let i = 0; i < seconds * 30; i++) line.step(1 / 30); };

test("extrusión: produce con cualquier número de capas y de bobinas a la vez", () => {
  for (let layers = EXTRUSION_LIMITS.layers[0]; layers <= EXTRUSION_LIMITS.layers[1]; layers++) for (let lanes = EXTRUSION_LIMITS.lanes[0]; lanes <= EXTRUSION_LIMITS.lanes[1]; lanes++) {
    const line = new Extrusion();
    line.set("layers", layers); line.set("lanes", lanes);
    run(line, 60);
    const half = line.pallets;
    run(line, 60);
    assert.ok(half > 0 && line.pallets > half, `se atasca con ${layers} y ${lanes}`);
    assert.ok(line.finished().every((b) => b.layers === layers && b.lanes === lanes && b.size > 0.99));
  }
});

test("extrusión: un cambio de color tarda en llegar y ninguna bobina mezcla recetas", () => {
  const line = new Extrusion();
  run(line, 20);
  const before = line.winding;
  line.paint(1); line.set("layers", 2);
  assert.equal(before.colour, 0);
  run(line, 2);
  assert.equal(line.winding.colour, 0);
  assert.ok(line.changing);
  run(line, 4);
  assert.deepEqual([line.winding.colour, line.winding.layers, line.changing], [1, 2, false]);
  assert.deepEqual([before.colour, before.layers], [0, 3]);
});

test("extrusión: cambiar sin parar no la rompe", () => {
  const line = new Extrusion();
  for (let i = 0; i < 500; i++) {
    line.paint(i % 3); line.set("layers", 1 + (i * 7) % 4); line.set("lanes", (i * 5) % 4);
    run(line, 0.7);
    assert.ok(line.pallet.length <= PALLET && line.moving.every((m, k) => m.at <= 1 && (!k || m.at < line.moving[k - 1].at)));
  }
  const before = line.pallets;
  run(line, 60);
  assert.ok(line.pallets > before);
  assert.equal(new Set(line.finished().map((b) => b.id)).size, line.finished().length);
});
