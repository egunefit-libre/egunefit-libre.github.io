import { test } from "node:test";
import assert from "node:assert/strict";
import * as texto from "../comun/texto.js";

test("unir: «a, b y c»; dos → «a y b»; uno → él; vacío → «»", () => {
  assert.equal(texto.unir(["a", "b", "c"]), "a, b y c");
  assert.equal(texto.unir(["a", "b"]), "a y b");
  assert.equal(texto.unir(["a"]), "a");
  assert.equal(texto.unir([]), "");
});

test("normal: quita acentos, pasa a minúsculas y colapsa espacios (también internos)", () => {
  assert.equal(texto.normal("  ÁrBol   Ñandú  "), "arbol nandu");
  assert.equal(texto.normal("a \t b"), "a b");
  assert.equal(texto.normal(""), "");
});

test("largo: cuenta puntos de código (un emoji = 1); undefined → 0", () => {
  assert.equal(texto.largo("abc"), 3);
  assert.equal(texto.largo("a😀b"), 3);
  assert.equal(texto.largo(""), 0);
  assert.equal(texto.largo(undefined), 0);
});

test("plural: 1 → singular; 0 y otros → plural", () => {
  assert.equal(texto.plural(1, "serie", "series"), "1 serie");
  assert.equal(texto.plural(0, "serie", "series"), "0 series");
  assert.equal(texto.plural(3, "serie", "series"), "3 series");
});
