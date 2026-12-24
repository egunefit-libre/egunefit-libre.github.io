import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { qrDe } from "../editor/qr.js?v=0.9.0";

test("qrDe: texto corto → SVG con título accesible", () => {
  const s = String(qrDe("hola"));
  assert.ok(s.startsWith("<svg"));
  assert.ok(s.includes("Código QR"));
});

test("qrDe: el enlace de test/fixtures/v1/enlace-completo.txt da SVG", () => {
  const enlace = readFileSync(new URL("./fixtures/v1/enlace-completo.txt", import.meta.url), "utf8").trim();
  assert.ok(String(qrDe(`http://localhost/app/#${enlace}`)).startsWith("<svg"));
});

test("qrDe: 2953 caracteres caben, 2954 no", () => {
  assert.ok(String(qrDe("a".repeat(2953))).startsWith("<svg"));
  assert.equal(qrDe("a".repeat(2954)), null);
});

test("qrDe: el mismo texto dos veces da el mismo resultado (también null)", () => {
  assert.equal(qrDe("repetido"), qrDe("repetido"));
  const largo = "a".repeat(2954);
  assert.equal(qrDe(largo), null);
  assert.equal(qrDe(largo), null);
});

test("qrDe: otro texto da otro SVG", () => {
  const a = String(qrDe("uno"));
  assert.notEqual(String(qrDe("dos")), a);
  assert.equal(String(qrDe("uno")), a);
});
