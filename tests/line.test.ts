import assert from "node:assert/strict";
import { test } from "node:test";
import { Line } from "../src/client/line";

const run = (line: Line, seconds: number) => { for (let i = 0; i < seconds * 60; i++) line.step(1 / 60); };

test("la línea produce sola, sin que las piezas se pisen", () => {
  const line = new Line(() => 0.5);
  run(line, 120);
  assert.ok(line.made > 35, `solo ${line.made} piezas`);
  assert.ok(line.oee > 0.9, `OEE ${line.oee}`);
  const xs = line.parts.map((p) => p.x);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i - 1] - xs[i] > 1.4, `piezas a ${xs[i - 1] - xs[i]}`);
});

test("una avería baja el OEE y se repara sola", () => {
  const line = new Line(() => 0.5);
  run(line, 60);
  let fixed = "";
  line.onFixed = (s) => { fixed = s.id; };
  const before = line.oee;
  line.break("press");
  run(line, 2);
  assert.ok(line.stations[0].broken);
  run(line, 8);
  assert.equal(fixed, "press");
  assert.ok(line.oee < before - 0.05, `${before} a ${line.oee}`);
});

test("calidad aparta las piezas malas y no llegan al palé", () => {
  const line = new Line(() => 0);
  run(line, 60);
  assert.equal(line.made, 0);
  assert.equal(line.oee, 0);
});
