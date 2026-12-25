// Compatibilidad hacia atrás: datos inventados de la v1 congelados en test/fixtures/v1.
// Estos fixtures NO se regeneran nunca. Si un cambio los rompe, hace falta subir `v` y escribir la migración
// (PASOS_* en nucleo/formato.js), no tocar los fixtures.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { validarPlan, validarEstado, migrarEstado } from "../nucleo/formato.js?v=0.9.1";
import { deEnlace } from "../nucleo/enlace.js?v=0.9.1";
import { leerArchivo, leerPersonal } from "../nucleo/archivo.js?v=0.9.1";
import { aplicarPlan } from "../nucleo/estado.js?v=0.9.1";

const leer = f => readFileSync(new URL("./fixtures/v1/" + f, import.meta.url), "utf8").trim();
const json = f => JSON.parse(leer(f));
// El JSON que viaja dentro del enlace, sin pasar por el lector.
const crudo = f => JSON.parse(inflateSync(Buffer.from(leer(f).slice("p1.".length), "base64url")).toString("utf8"));

// Valores escritos aquí a mano: lo que tiene que salir de cualquiera de las formas en que viaja el plan.
function esElPlan(p) {
  validarPlan(p);
  assert.deepEqual([p.v, p.id, p.cli, p.rev, p.fecha, p.revisar], [1, "plan0ejemplo1", "Nerea Ñíguez", 3, "2026-10-05", "2026-11-02"]);
  assert.equal(p.nota, "Calienta antes de empezar 🔥. Si algo duele, para.");
  assert.deepEqual(p.pautas[1], { t: "Respiración", x: "Suelta el aire al hacer el esfuerzo.\nNo lo aguantes «nunca»." });
  assert.equal(p.pautas.length, 2);
  assert.deepEqual(p.fichas.b1, { n: "Press de banca", reg: "srp", alt: ["b6"], vid: "https://example.com/v/press" });
  assert.deepEqual(p.fichas.b6, { n: "Press de pecho con banda", reg: "srp" });
  assert.deepEqual(p.fichas.b36, { n: "Sentadilla con la mochila 🎒", reg: "srp", nota: "Talones siempre apoyados.", alt: ["c-sentadilla-a-silla"] });
  assert.deepEqual(p.fichas.b63, { n: "Plancha", reg: "t" });
  assert.deepEqual(p.fichas.b83, { n: "Bici estática", reg: "t", nota: "Ritmo cómodo: que puedas hablar." });
  assert.deepEqual(p.fichas.b91, { n: "Gato-camello", reg: "chk" });
  assert.deepEqual(p.fichas["c-paseo-del-granjero"], { n: "Paseo del granjero", reg: "t", alt: ["b83"] });
  assert.equal(Object.keys(p.fichas).length, 9);
  assert.deepEqual(p.pesos, { b1: { kg: 32.5, rev: 3 }, b36: { kg: 8, rev: 1 } });
  assert.deepEqual(p.dias.map(d => d.n), ["Día A · Fuerza", "Día B · Cardio y agarre"]);
  assert.deepEqual(p.dias[0].bloques[0].ej, [{ id: "b91" }, { id: "c-respiracion-diafragmatica", series: 0 }]);
  assert.deepEqual(p.dias[0].bloques[1].ej[0], { id: "b1", series: 3, reps: "8-10", des: 90, esf: 7 });
  assert.deepEqual(p.dias[0].bloques[2].ej, [{ id: "b63", series: 3, desc: "30-45 s", des: 0 }]);
  assert.equal(p.dias[1].bloques[1].elegir, true);
  assert.deepEqual(p, json("plan.json"));
}

test("compat v1: el enlace corto se lee y completa las fichas de base", async () => {
  const fichas = crudo("enlace.txt").fichas;
  assert.equal(fichas.b1.n, undefined);
  assert.equal(fichas.b1.reg, undefined);
  assert.equal(fichas.b36.n, "Sentadilla con la mochila 🎒");   // nombre propio: sí viaja
  assert.equal(fichas.b36.reg, undefined);
  esElPlan(await deEnlace(leer("enlace.txt")));
});

test("compat v1: el enlace completo se lee y da el plan", async () => {
  assert.equal(crudo("enlace-completo.txt").fichas.b1.n, "Press de banca");
  esElPlan(await deEnlace(leer("enlace-completo.txt")));
});

test("compat v1: el archivo .plan se lee y da el plan", () => {
  const r = leerArchivo(leer("plan.plan"));
  assert.equal(r.tipo, "plan");
  esElPlan(r.plan);
});

// Valores escritos aquí a mano: el estado de la app, suelto o dentro de su copia.
function esElEstado(e) {
  validarEstado(e);
  assert.equal(e.v, 1);
  esElPlan(e.plan);
  assert.deepEqual(e.pesos, { b36: 8, b1: 32.5, b34: 40, "c-sentadilla-en-banco": 6 });
  assert.deepEqual(e.cambios, { b36: "c-sentadilla-en-banco" });
  assert.deepEqual(e.propios, { "c-sentadilla-en-banco": { n: "Sentadilla en banco", reg: "srp", o: "b36" } });
  assert.deepEqual(e.nombres, { b34: "Sentadilla con barra" });
  assert.deepEqual(e.desde, { b1: 3 });
  assert.equal(e.ultimaCopia, "2026-10-08");
  const dia = "Día A · Fuerza";
  assert.deepEqual(e.registros, [
    { fecha: "2026-09-10", rev: 2, id: "b1", series: 3, reps: 8, peso: 30, esf: 6, dia },
    { fecha: "2026-09-10", rev: 2, id: "b34", series: 2, tot: 4, ps: 3, reps: 8, peso: 40, dia },
    { fecha: "2026-10-06", rev: 3, id: "b1", series: 3, reps: 9, peso: 32.5, esf: 8, nota: "La última costó; «casi» 😅", dia },
    { fecha: "2026-10-06", rev: 3, id: "b36", por: "c-sentadilla-en-banco", series: 2, reps: 12, peso: 6, dia },
    { fecha: "2026-10-06", rev: 3, id: "b63", series: 3, seg: 40, dia },
    { fecha: "2026-10-06", rev: 3, id: "b91", hecho: true },
    { fecha: "2026-10-08", rev: 3, id: "b83", seg: 480, hecho: true, min: 8, dia: "Día B · Cardio y agarre" },
    { fecha: "2026-10-08", rev: 3, id: "c-paseo-del-granjero", dolor: true, nota: "Molestia en la muñeca." },
  ]);
}

test("compat v1: el estado se migra, valida y conserva el historial", () => {
  esElEstado(migrarEstado(json("estado.json")));
});

test("compat v1: la copia se lee entera", () => {
  const r = leerArchivo(leer("copia.json"));
  assert.equal(r.tipo, "copia");
  assert.equal(r.fecha, "2026-10-09");
  esElEstado(r.estado);
});

test("compat v1: la copia del editor (personal) se lee entera", () => {
  const r = leerArchivo(leer("personal.json"), ["plan", "personal"], { personal: leerPersonal });
  assert.equal(r.tipo, "personal");
  assert.equal(r.fecha, "2026-10-09");
  const { id, biblioteca, borrador, enviado, movil } = r.datos;
  assert.equal(id, "plan0ejemplo1");
  assert.equal(Object.keys(biblioteca).length, 6);
  assert.deepEqual(biblioteca.b1, { vid: "https://example.com/v/press", alt: ["b6"], def: { series: 3, reps: "8-10", des: 90 } });
  assert.deepEqual(biblioteca.b2, { oculta: true });
  assert.deepEqual(biblioteca["c-sentadilla-a-silla"], { n: "Sentadilla a silla", reg: "srp", zona: 4 });
  assert.deepEqual([borrador.rev, borrador.nom, borrador.ape, borrador.notas.b1], [4, "Nerea", "Ñíguez", "Escápulas juntas."]);
  assert.equal(borrador.dias[0].bloques[1].ej[0].reps, "8-10");
  assert.deepEqual([enviado.rev, enviado.nom, enviado.ape, enviado.notas.b1], [3, "Nerea", "Ñíguez", "Escápulas juntas."]);
  const { nom, ape, notas, ...plan } = enviado;
  esElPlan(plan);
  assert.equal(movil.fecha, "2026-10-09");
  assert.deepEqual(movil.nombres, { "c-sentadilla-en-banco": "Sentadilla en banco" });
  assert.deepEqual(movil.registros, json("estado.json").registros);
});

test("compat v1: aplicar el plan de nuevo no pierde registros", () => {
  const e = migrarEstado(json("estado.json"));
  const plan = json("plan.json");
  for (const p of [plan, { ...plan, rev: 4 }]) {
    const otro = aplicarPlan(e, p, "2026-10-06");
    assert.equal(otro.registros.length, 8);
    assert.deepEqual(otro.registros, e.registros);
    assert.deepEqual(otro.cambios, e.cambios);
    assert.deepEqual(otro.propios, e.propios);
  }
});
