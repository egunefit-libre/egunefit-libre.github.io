import { test } from "node:test";
import assert from "node:assert/strict";
import { estado, montar } from "./editor-minimo.js";
import { planEjemplo } from "./plan-ejemplo.js";

const { pantGenerar, MAX_ENLACE } = await import("../editor/generar.js?v=0.9.3");
// El SVG va marcado, como el de qr.js: un texto saldría escapado.
const { html: marcado } = await import("../comun/html.js?v=0.9.3");

const CORTO = "https://egunefit.example/c/abc123";
const mostrar = (a, { url = "http://localhost/app/#x", corto = CORTO } = {}) => {
  estado.v.gen = { plan: planEjemplo, url, corto };
  return String(pantGenerar());
};

test("sin almacen.qr: no hay QR ni nota", () => {
  const html = mostrar(montar());
  assert.ok(!html.includes('class="qr"'));
  assert.ok(!html.includes("QR"));
});

test("con qr que devuelve SVG: lo pinta dentro de .qr", () => {
  const a = montar();
  a.qr = () => marcado`<svg>X</svg>`;
  const html = mostrar(a);
  assert.ok(html.includes('class="qr"'));
  assert.ok(html.includes("<svg>X</svg>"));
});

test("con qr que devuelve null: nota de demasiado largo", () => {
  const a = montar();
  a.qr = () => null;
  const html = mostrar(a);
  assert.ok(html.includes("Demasiado largo para un QR"));
  assert.ok(!html.includes('class="qr"'));
});

test("el QR se pide del enlace corto si lo hay", () => {
  const a = montar();
  let pedido;
  a.qr = t => { pedido = t; return "<svg/>"; };
  mostrar(a);
  assert.equal(pedido, CORTO);
});

test("si el enlace no cabe (sin corto), qr no se llama", () => {
  const a = montar();
  let llamadas = 0;
  a.qr = () => { llamadas++; return "<svg/>"; };
  const html = mostrar(a, { url: "http://localhost/app/#" + "a".repeat(MAX_ENLACE + 10), corto: null });
  assert.equal(llamadas, 0);
  assert.ok(!html.includes('class="qr"'));
  assert.ok(!html.includes("Demasiado largo para un QR"));
});
