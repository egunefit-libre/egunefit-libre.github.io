import { test } from "node:test";
import assert from "node:assert/strict";
import { estado } from "./editor-minimo.js";
import { datosLibre } from "../editor/almacen.js?v=0.9.3";

const { sinPlan } = await import("../editor/movil-libre.js?v=0.9.3");

test("sinPlan: solo sin plan generado ni borrador; la biblioteca no cuenta", () => {
  const guardado = new Map();
  const datos = datosLibre({ getItem: k => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, v) }, "c", assert.fail);
  estado.ponerAlmacen(datos);
  assert.equal(sinPlan(), true);
  datos.guardarFicha("x", { n: "Mía", reg: "srp" });
  assert.equal(sinPlan(), true);
  const plan = datos.borrador();
  datos.guardarBorrador(plan);
  assert.equal(sinPlan(), false);
  datos.generado(plan);
  assert.equal(sinPlan(), false);
});
