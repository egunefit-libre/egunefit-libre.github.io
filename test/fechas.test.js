import { test } from "node:test";
import assert from "node:assert/strict";
import { isoDe, deIso, formatear, fechaTs, minSeg, duracion } from "../comun/fechas.js";

test("isoDe: rellena mes y día de un dígito, en hora local", () => {
  assert.equal(isoDe(new Date(2026, 0, 5)), "2026-01-05");
  assert.equal(isoDe(new Date(2026, 11, 31, 23, 59)), "2026-12-31");
});

test("deIso: ida y vuelta con isoDe (un dígito y 31 dic)", () => {
  for (const iso of ["2026-01-05", "2026-03-09", "2026-12-31"]) assert.equal(isoDe(deIso(iso)), iso);
  const d = deIso("2026-12-31");
  assert.deepEqual([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()], [2026, 11, 31, 0]);
});

test("formatear: «15 sept 2026» (como Intl es-ES, ADR 0020) y sin el punto de «dic.»", () => {
  assert.equal(formatear(new Date(2026, 8, 15)), "15 sept 2026");
  assert.equal(formatear(new Date(2026, 11, 3)), "3 dic 2026");
  assert.ok(!formatear(new Date(2026, 11, 3)).includes("."));
});

test("fechaTs: formatea un timestamp en hora local", () => {
  assert.equal(fechaTs(new Date(2026, 8, 15, 12).getTime()), "15 sept 2026");
});

test("minSeg: segundos → m:ss", () => {
  assert.equal(minSeg(0), "0:00");
  assert.equal(minSeg(59), "0:59");
  assert.equal(minSeg(60), "1:00");
  assert.equal(minSeg(90), "1:30");
  assert.equal(minSeg(605), "10:05");
});

test("duracion: «45 s», «2 min», «1:30 min»", () => {
  assert.equal(duracion(45), "45 s");
  assert.equal(duracion(120), "2 min");
  assert.equal(duracion(90), "1:30 min");
});
