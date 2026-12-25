import { test } from "node:test";
import assert from "node:assert/strict";
import { datosLibre } from "../editor/almacen.js?v=0.9.3";
import { revisarDesde, generarPlan } from "../nucleo/edicion.js?v=0.9.3";
import { sinUsar, alEditar } from "../editor/entrenar.js?v=0.9.3";
import { exportarPersonal, leerPersonal, leerArchivo } from "../nucleo/archivo.js?v=0.9.3";
import { BIBLIOTECA, esBase } from "../nucleo/biblioteca.js?v=0.9.3";
import { planEjemplo } from "./plan-ejemplo.js";

const CLAVE = "libre-test";
const falso = () => { const m = new Map(); return { m, getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const nada = () => {};

test("almacén vacío: id, borrador vacío, sin escribir, sin enviado", () => {
  const a = falso(), d = datosLibre(a, CLAVE, nada);
  assert.equal(d.id().length, 12);
  const b = d.borrador();
  assert.equal(b.rev, 1);
  assert.deepEqual(b.dias, []);
  assert.equal(b.cli, "");
  assert.equal(b.id, d.id());
  assert.equal(a.m.size, 0);
  assert.equal(d.enviado(), null);
  assert.equal(d.descartable(), false);
});

test("borrador: el mismo objeto mientras no cambie nada", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  assert.equal(d.borrador(), d.borrador());
});

// Una «revisar» que no es fecha cuenta como sin fecha.
const RARAS = ["xx", 5, {}, true];
const conBorrador = revisar => {
  const d = datosLibre(falso(), CLAVE, nada);
  d.abrirCopia({ id: planEjemplo.id, biblioteca: {}, borrador: { ...revisarDesde(planEjemplo), revisar }, enviado: null });
  return d;
};
const conEnviado = revisar => {
  const d = datosLibre(falso(), CLAVE, nada);
  d.generado({ ...planEjemplo, revisar });
  return d;
};
const sinFecha = (d, esperado, revisar) => {
  const b = d.borrador();
  assert.equal("revisar" in b, false, JSON.stringify(revisar));
  assert.deepEqual(b, esperado);
  assert.equal(d.borrador(), b);
};
const esperado = () => { const { revisar, ...b } = revisarDesde(planEjemplo); return b; };

test("borrador guardado con «revisar» que no es fecha: sin la propiedad, lo demás igual, mismo objeto", () => {
  for (const x of RARAS) sinFecha(conBorrador(x), esperado(), x);
});

test("borrador desde enviado con «revisar» que no es fecha: sin la propiedad, lo demás igual, mismo objeto", () => {
  for (const x of RARAS) sinFecha(conEnviado(x), esperado(), x);
});

test("borrador: una «revisar» que es fecha se conserva", () => {
  for (const d of [conBorrador("2026-12-31"), conEnviado("2026-12-31")]) assert.equal(d.borrador().revisar, "2026-12-31");
});

test("guardarBorrador: guarda JSON en la clave y otro datosLibre lo lee", () => {
  const a = falso(), d = datosLibre(a, CLAVE, nada);
  const b = { ...d.borrador(), cli: "Ana" };
  d.guardarBorrador(b);
  const j = JSON.parse(a.m.get(CLAVE));
  assert.deepEqual(Object.keys(j).sort(), ["biblioteca", "borrador", "enviado", "id"]);
  assert.deepEqual(j.borrador, b);
  const d2 = datosLibre(a, CLAVE, nada);
  assert.equal(d2.id(), d.id());
  assert.deepEqual(d2.borrador(), b);
  assert.equal(d.descartable(), true);
  assert.equal(d2.descartable(), true);
});

test("generado: borrador null, enviado el plan, borrador siguiente revisión", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  d.guardarBorrador({ ...d.borrador(), cli: "Ana" });
  d.generado(planEjemplo);
  assert.equal(d.enviado(), planEjemplo);
  assert.equal(d.descartable(), false);
  const b = d.borrador();
  assert.deepEqual(b, revisarDesde(planEjemplo));
  assert.equal(b.rev, planEjemplo.rev + 1);
  assert.equal(b.fecha, undefined);
  assert.equal(b.fichas, undefined);
});

test("descartar: vuelve a la revisión siguiente del enviado", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  d.generado(planEjemplo);
  d.guardarBorrador({ ...d.borrador(), nota: "cambio" });
  assert.equal(d.descartable(), true);
  d.descartar();
  assert.equal(d.descartable(), false);
  assert.deepEqual(d.borrador(), revisarDesde(planEjemplo));
});

test("guardarFicha: ficha propia en fichas(); mismo objeto si no cambia; otro si cambia; incluye base", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  const f1 = d.fichas();
  assert.equal(d.fichas(), f1);
  for (const b of BIBLIOTECA) assert.ok(f1[b.id], b.id);
  assert.ok(esBase(BIBLIOTECA[0].id));
  d.guardarFicha("propia1", { n: "Zancadas raras", reg: "srp" });
  const f2 = d.fichas();
  assert.notEqual(f2, f1);
  assert.equal(f2.propia1.n, "Zancadas raras");
  assert.equal(d.fichas(), f2);
});

test("JSON roto: no lanza, empieza vacío, rescata el texto sin tocar la original", () => {
  const a = falso();
  a.m.set(CLAVE, "{roto");
  const d = datosLibre(a, CLAVE, nada);
  assert.equal(d.enviado(), null);
  assert.equal(d.borrador().rev, 1);
  const claves = [...a.m.keys()];
  const rescate = claves.filter(k => /^libre-test-rescate-\d+$/.test(k));
  assert.equal(rescate.length, 1);
  assert.equal(a.m.get(rescate[0]), "{roto");
  assert.equal(a.m.get(CLAVE), "{roto");
  d.guardarBorrador({ ...d.borrador(), cli: "X" });
  assert.equal(JSON.parse(a.m.get(CLAVE)).borrador.cli, "X");
});

test("setItem que lanza: llama a alFallar, no lanza y los datos en memoria cambian", () => {
  const a = { getItem: () => null, setItem: () => { throw new Error("lleno"); } };
  let fallos = 0;
  const d = datosLibre(a, CLAVE, () => fallos++);
  assert.doesNotThrow(() => d.guardarBorrador({ ...d.borrador(), cli: "Ana" }));
  assert.equal(fallos, 1);
  assert.equal(d.borrador().cli, "Ana");
  d.generado(planEjemplo);
  assert.equal(fallos, 2);
  assert.equal(d.enviado(), planEjemplo);
});

test("nuevaFicha: nombre nuevo crea c-<slug>, queda en fichas() y se guarda", () => {
  const a = falso(), d = datosLibre(a, CLAVE, nada);
  assert.deepEqual(d.nuevaFicha({ n: "Sentadilla Búlgara Rara" }), { id: "c-sentadilla-bulgara-rara" });
  assert.equal(d.fichas()["c-sentadilla-bulgara-rara"].n, "Sentadilla Búlgara Rara");
  assert.equal(datosLibre(a, CLAVE, nada).fichas()["c-sentadilla-bulgara-rara"].n, "Sentadilla Búlgara Rara");
});

test("nuevaFicha: mismo nombre con otras mayúsculas, tildes o espacios es el mismo ejercicio", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  d.nuevaFicha({ n: "Sentadilla Búlgara Rara" });
  const antes = d.fichas();
  assert.deepEqual(d.nuevaFicha({ n: "  sentadilla bulgara rara " }), { id: "c-sentadilla-bulgara-rara", ya: true });
  assert.equal(d.fichas(), antes);
});

test("nuevaFicha: nombre sin letras ni números es vacío y no guarda", () => {
  const a = falso(), d = datosLibre(a, CLAVE, nada);
  assert.deepEqual(d.nuevaFicha({ n: "💪" }), { vacio: true });
  assert.deepEqual(d.nuevaFicha({ n: "  " }), { vacio: true });
  assert.equal(a.m.size, 0);
});

test("nuevaFicha: nombre de base o sinónimo usa la de base, sin crear propia", () => {
  const e = BIBLIOTECA.find(x => x.sin?.length);
  const d = datosLibre(falso(), CLAVE, nada);
  const antes = d.fichas();
  assert.deepEqual(d.nuevaFicha({ n: e.n }), { id: e.id, ya: true });
  assert.deepEqual(d.nuevaFicha({ n: e.sin[0] }), { id: e.id, ya: true });
  assert.equal(d.fichas(), antes);
});

test("nuevaFicha: choque con una propia renombrada; por nombre nuevo la encuentra", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  assert.deepEqual(d.nuevaFicha({ n: "Zzz" }), { id: "c-zzz" });
  d.guardarFicha("c-zzz", { ...d.fichas()["c-zzz"], n: "Zzz con banda" });
  const antes = d.fichas();
  assert.deepEqual(d.nuevaFicha({ n: "Zzz" }), { choque: "Zzz con banda" });
  assert.equal(d.fichas(), antes);
  assert.deepEqual(d.nuevaFicha({ n: "Zzz con banda" }), { id: "c-zzz", ya: true });
});

test("nuevaFicha: una oculta (propia o de base) vuelve a la biblioteca", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  d.nuevaFicha({ n: "Zzz" });
  d.guardarFicha("c-zzz", { ...d.fichas()["c-zzz"], oculta: true });
  assert.equal(d.fichas()["c-zzz"].oculta, true);
  assert.deepEqual(d.nuevaFicha({ n: "Zzz" }), { id: "c-zzz", ya: true });
  assert.notEqual(d.fichas()["c-zzz"].oculta, true);
  const e = BIBLIOTECA[0];
  d.guardarFicha(e.id, { ...d.fichas()[e.id], oculta: true });
  assert.equal(d.fichas()[e.id].oculta, true);
  assert.deepEqual(d.nuevaFicha({ n: e.n }), { id: e.id, ya: true });
  assert.notEqual(d.fichas()[e.id].oculta, true);
});

test("vacio: true al principio; false con borrador, enviado o biblioteca", () => {
  assert.equal(datosLibre(falso(), CLAVE, nada).vacio(), true);
  const a = datosLibre(falso(), CLAVE, nada);
  a.guardarBorrador({ ...a.borrador(), cli: "Ana" });
  assert.equal(a.vacio(), false);
  const b = datosLibre(falso(), CLAVE, nada);
  b.generado(planEjemplo);
  assert.equal(b.vacio(), false);
  const c = datosLibre(falso(), CLAVE, nada);
  c.nuevaFicha({ n: "Zzz" });
  assert.equal(c.vacio(), false);
});

const planAjeno = {
  ...planEjemplo, id: "otroid123456", rev: 4,
  fichas: { [BIBLIOTECA[0].id]: { n: "Cambiado en el plan", reg: "srp" }, "c-sentadilla-goblet": { n: "Sentadilla goblet", reg: "srp" }, "c-yaestaba": { n: "Del plan", reg: "t" } },
};

test("abrirPlan: id, enviado y borrador siguiente; descartable false", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  d.abrirPlan(planAjeno);
  assert.equal(d.id(), planAjeno.id);
  assert.equal(d.enviado(), planAjeno);
  assert.equal(d.descartable(), false);
  assert.deepEqual(d.borrador(), revisarDesde(planAjeno));
  assert.equal(d.borrador().rev, planAjeno.rev + 1);
  assert.equal(d.borrador().id, planAjeno.id);
});

test("abrirPlan: añade los propios que faltan y lo que cambia a los de base; lo cambiado aquí se queda", () => {
  const a = falso(), d = datosLibre(a, CLAVE, nada);
  d.guardarFicha("c-yaestaba", { n: "Mío", reg: "srp" });
  d.abrirPlan(planAjeno);
  const f = d.fichas();
  assert.deepEqual({ n: f["c-sentadilla-goblet"].n, reg: f["c-sentadilla-goblet"].reg }, { n: "Sentadilla goblet", reg: "srp" });
  assert.equal(f["c-yaestaba"].n, "Mío");
  assert.equal(f["c-yaestaba"].reg, "srp");
  assert.equal(f[BIBLIOTECA[0].id].n, "Cambiado en el plan");
  assert.equal(f[BIBLIOTECA[0].id].reg, BIBLIOTECA[0].reg);
  const bib = JSON.parse(a.m.get(CLAVE)).biblioteca;
  assert.deepEqual(bib[BIBLIOTECA[0].id], { n: "Cambiado en el plan" });
  assert.deepEqual(Object.keys(bib).sort(), [BIBLIOTECA[0].id, "c-sentadilla-goblet", "c-yaestaba"].sort());
});

test("abrirPlan: un de base sin cambios no entra en la biblioteca", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  d.abrirPlan({ ...planAjeno, fichas: { b1: { n: BIBLIOTECA.find(e => e.id === "b1").n, reg: "srp" } } });
  assert.deepEqual(d.copia().biblioteca, {});
});

// Un plan de la misma id con esas fichas.
const conFichas = (fichas, rev = 1) => ({ ...planAjeno, rev, fichas });
const deBanca = mas => ({ n: "Press de banca", reg: "srp", ...mas });

test("abrirPlan: lo que sigue como en la versión anterior del plan, o vacío, toma lo del plan (de base y propios)", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  d.abrirPlan(conFichas({ b1: deBanca({ n: "Banca uno", vid: "https://x.es/1", alt: ["b2"] }), "c-mio": { n: "Uno", reg: "srp", nota: "n1" } }));
  d.abrirPlan(conFichas({ b1: deBanca({ n: "Banca dos", vid: "https://x.es/2", nota: "nueva", alt: ["b3"] }), "c-mio": { n: "Dos", reg: "t", nota: "n2" } }, 2));
  assert.deepEqual(d.copia().biblioteca, { b1: { n: "Banca dos", vid: "https://x.es/2", nota: "nueva", alt: ["b3"] }, "c-mio": { n: "Dos", reg: "t", nota: "n2" } });
  d.abrirPlan(conFichas({ b1: deBanca({ vid: "https://x.es/3" }) }, 3));
  assert.equal(d.fichas().b1.n, "Press de banca");   // en el otro ha vuelto al nombre de base
  assert.equal(d.fichas().b1.vid, "https://x.es/3");
});

test("abrirPlan: lo cambiado aquí después se queda; de otro plan no hay versión anterior", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  d.abrirPlan(conFichas({ b1: deBanca({ vid: "https://x.es/1", nota: "a" }) }));
  d.guardarFicha("b1", { ...d.fichas().b1, vid: "https://x.es/aqui" });
  d.abrirPlan(conFichas({ b1: deBanca({ vid: "https://x.es/2", nota: "b" }) }, 2));
  assert.deepEqual([d.fichas().b1.vid, d.fichas().b1.nota], ["https://x.es/aqui", "b"]);
  d.abrirPlan(conFichas({ b1: deBanca({ vid: "https://x.es/3", nota: "c" }) }, 3));
  assert.deepEqual([d.fichas().b1.vid, d.fichas().b1.nota], ["https://x.es/aqui", "c"]);
  d.abrirPlan({ ...conFichas({ b1: deBanca({ nota: "de otro plan" }) }), id: "otro9999abcd" });
  assert.equal(d.fichas().b1.nota, "c");
});

test("abrirPlan: lo que el plan no trae no se borra; oculta, def y zona de aquí se conservan", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  const def = { series: 4, reps: "6" };
  d.guardarFicha("b1", { ...d.fichas().b1, vid: "https://x.es/1", nota: "mía", alt: ["b2"], def, oculta: true });
  d.guardarFicha("c-mio", { n: "Mío", reg: "srp", zona: 3, def, oculta: true });
  d.abrirPlan(conFichas({ b1: deBanca(), "c-mio": { n: "Mío", reg: "srp", nota: "del plan" } }));
  assert.deepEqual(d.copia().biblioteca, {
    b1: { vid: "https://x.es/1", nota: "mía", alt: ["b2"], def, oculta: true },
    "c-mio": { n: "Mío", reg: "srp", zona: 3, def, oculta: true, nota: "del plan" },
  });
});

// El otro dispositivo: un plan con un ejercicio de base y uno propio, generado con sus fichas.
function otroDispositivo() {
  const d = datosLibre(falso(), CLAVE, nada);
  d.nuevaFicha({ n: "Mi ejercicio", reg: "srp" });
  d.guardarFicha("b1", { ...d.fichas().b1, n: "Banca de casa", vid: "https://x.es/1", nota: "codos cerca", alt: ["b2"] });
  const genera = () => {
    const plan = generarPlan(d.borrador(), d.fichas(), "2026-12-02");
    d.generado(plan);
    return plan;
  };
  d.guardarBorrador({ ...d.borrador(), cli: "Ana", dias: [{ n: "A", bloques: [{ n: "Fuerza", ej: [{ id: "b1", series: 3, reps: "8" }, { id: "c-mi-ejercicio", series: 3, reps: "8" }] }] }] });
  return { d, genera };
}

test("abrirPlan: tras abrir el plan de la app sin tocar nada no hay cambios sin usar, y el vídeo sigue al del otro", () => {
  const otro = otroDispositivo(), d = datosLibre(falso(), CLAVE, nada);
  for (const [i, vid] of ["https://x.es/1", "https://x.es/2", "https://x.es/3"].entries()) {
    otro.d.guardarFicha("b1", { ...otro.d.fichas().b1, vid });
    const plan = otro.genera();
    d.abrirPlan(plan, true);
    assert.deepEqual([d.fichas().b1.n, d.fichas().b1.vid], ["Banca de casa", vid], `vez ${i}`);
    assert.equal(sinUsar(d.copia(), plan), false, `vez ${i}`);
    assert.equal(alEditar(d.copia(), plan), "sigue", `vez ${i}`);
  }
});

test("enApp: lo fijan abrirPlan de la app y compartido; se guarda; otro abrirPlan no lo cambia", () => {
  const a = falso(), d = datosLibre(a, CLAVE, nada);
  assert.equal(d.enApp(), null);
  d.abrirPlan(planAjeno);
  assert.equal(d.enApp(), null);
  d.abrirPlan(planEjemplo, true);
  assert.equal(d.enApp(), planEjemplo);
  d.abrirPlan(planAjeno);
  assert.deepEqual(d.enApp(), planEjemplo);
  d.generado(planAjeno);
  assert.deepEqual(d.enApp(), planEjemplo);
  d.compartido(planAjeno);
  assert.deepEqual(datosLibre(a, CLAVE, nada).enApp(), planAjeno);
});

test("enApp: no sobrevive a abrirCopia de una copia exportada", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  d.abrirPlan(planEjemplo, true);
  const { datos } = leerArchivo(exportarPersonal(d.copia(), "2026-12-02"), ["personal"], { personal: leerPersonal });
  assert.equal("enApp" in datos, false);
  d.abrirCopia(datos);
  assert.equal(d.enApp(), null);
});

test("abrirPlan: borra un borrador que hubiera", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  d.guardarBorrador({ ...d.borrador(), cli: "Ana" });
  assert.equal(d.descartable(), true);
  d.abrirPlan(planAjeno);
  assert.equal(d.descartable(), false);
  assert.notEqual(d.borrador().cli, "Ana");
});

test("copia y abrirCopia: otro datosLibre queda igual y lo anterior se sustituye", () => {
  const o = datosLibre(falso(), CLAVE, nada);
  o.nuevaFicha({ n: "Zzz" });
  o.generado(planEjemplo);
  o.guardarBorrador({ ...o.borrador(), cli: "Ana" });
  const a = falso(), d = datosLibre(a, CLAVE, nada);
  d.nuevaFicha({ n: "Qqq" });
  d.guardarBorrador({ ...d.borrador(), cli: "Otra" });
  d.abrirCopia(o.copia());
  assert.equal(d.id(), o.id());
  assert.deepEqual(d.borrador(), o.borrador());
  assert.deepEqual(d.enviado(), o.enviado());
  assert.deepEqual(d.fichas(), o.fichas());
  assert.equal(d.fichas()["c-qqq"], undefined);
  assert.deepEqual(datosLibre(a, CLAVE, nada).copia(), o.copia());
});

// ---------- historial del móvil ----------

const regs = [
  { fecha: "2026-12-10", rev: 2, id: "f1", series: 3, tot: 3, peso: 12 },
  { fecha: "2026-12-11", rev: 2, id: "f2", nota: "solo una nota" },
  { fecha: "2026-12-12", rev: 2, id: "f3", hecho: true, por: "f9" },
  { fecha: "2026-12-13", rev: 2, id: "f4", dolor: true, por: "c-propio" },
  { fecha: "2026-12-14", rev: 2, id: "f5", series: 1, por: "x-suelto" },
];
const estadoMovil = () => ({ v: 1, plan: planEjemplo, propios: { "c-propio": { n: "Mi ejercicio" } }, nombres: { "x-suelto": "Nombre suelto" }, registros: regs });

test("movil: sin importar es null", () => {
  assert.equal(datosLibre(falso(), CLAVE, nada).movil(), null);
});

test("importarMovil: guarda solo los registros que cuentan y devuelve cuántos", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  const n = d.importarMovil(estadoMovil(), "2026-12-15");
  assert.equal(n, 4);
  assert.equal(d.movil().fecha, "2026-12-15");
  assert.deepEqual(d.movil().registros.map(r => r.id), ["f1", "f3", "f4", "f5"]);
});

test("importarMovil: nombres de los por desde plan, propios y nombres", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  d.importarMovil(estadoMovil(), "2026-12-15");
  assert.deepEqual(d.movil().nombres, { f9: "Prensa de piernas", "c-propio": "Mi ejercicio", "x-suelto": "Nombre suelto" });
});

test("importarMovil: un por sin nombre conocido no entra en nombres", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  d.importarMovil({ registros: [{ fecha: "2026-12-10", id: "f1", hecho: true, por: "zzz" }] }, "2026-12-15");
  assert.deepEqual(d.movil().nombres, {});
});

test("importarMovil: persiste y otro datosLibre con el mismo almacén lo lee", () => {
  const a = falso();
  datosLibre(a, CLAVE, nada).importarMovil(estadoMovil(), "2026-12-15");
  const otro = datosLibre(a, CLAVE, nada);
  assert.equal(otro.movil().fecha, "2026-12-15");
  assert.equal(otro.movil().registros.length, 4);
  assert.equal(otro.copia().movil.fecha, "2026-12-15");
});

test("importarMovil: otra copia sustituye la anterior", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  d.importarMovil(estadoMovil(), "2026-12-15");
  const n = d.importarMovil({ registros: [{ fecha: "2026-12-20", id: "f1", hecho: true }] }, "2026-12-21");
  assert.equal(n, 1);
  assert.equal(d.movil().fecha, "2026-12-21");
  assert.deepEqual(d.movil().registros.map(r => r.id), ["f1"]);
  assert.deepEqual(d.movil().nombres, {});
});

test("importarMovil: no toca el resto de los datos", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  d.generado(planEjemplo);
  d.importarMovil(estadoMovil(), "2026-12-15");
  assert.deepEqual(d.enviado(), planEjemplo);
});

test("quitarMovil: lo borra, también de lo guardado", () => {
  const a = falso(), d = datosLibre(a, CLAVE, nada);
  d.generado(planEjemplo);
  d.importarMovil(estadoMovil(), "2026-12-15");
  d.quitarMovil();
  assert.equal(d.movil(), null);
  assert.equal("movil" in JSON.parse(a.m.get(CLAVE)), false);
  assert.equal(datosLibre(a, CLAVE, nada).movil(), null);
  assert.deepEqual(d.enviado(), planEjemplo);
});

test("abrirPlan conserva el historial del móvil", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  d.importarMovil(estadoMovil(), "2026-12-15");
  d.abrirPlan(planAjeno);
  assert.equal(d.movil().fecha, "2026-12-15");
  assert.equal(d.movil().registros.length, 4);
  assert.equal(d.id(), planAjeno.id);
});

test("abrirCopia sin movil lo conserva; con movil lo sustituye", () => {
  const o = datosLibre(falso(), CLAVE, nada);
  o.generado(planEjemplo);
  const d = datosLibre(falso(), CLAVE, nada);
  d.importarMovil(estadoMovil(), "2026-12-15");
  d.abrirCopia(o.copia());
  assert.equal(d.movil().fecha, "2026-12-15");
  const p = datosLibre(falso(), CLAVE, nada);
  p.importarMovil({ registros: [{ fecha: "2026-12-20", id: "f1", hecho: true }] }, "2026-12-21");
  d.abrirCopia(p.copia());
  assert.equal(d.movil().fecha, "2026-12-21");
});

// ---------- releer: lo que guarda otra ventana ----------

// Dos ventanas sobre el mismo almacén, las dos ya abiertas.
const dos = (preparar = () => {}) => {
  const a = falso();
  preparar(datosLibre(a, CLAVE, nada));
  return { a, una: datosLibre(a, CLAVE, nada), otra: datosLibre(a, CLAVE, nada) };
};
const conPlanGenerado = d => d.generado(planEjemplo);

test("releer: sin cambios es false, con el almacén vacío, con datos y tras guardar aquí; los datos no se tocan", () => {
  const vacio = datosLibre(falso(), CLAVE, nada), id = vacio.id(), b = vacio.borrador();
  assert.equal(vacio.releer(), false);
  assert.equal(vacio.id(), id);
  assert.equal(vacio.borrador(), b);
  const { una } = dos(conPlanGenerado);
  assert.equal(una.releer(), false);
  una.guardarBorrador({ ...una.borrador(), nota: "mía" });
  assert.equal(una.releer(), false);
});

test("releer: otra ventana guarda → true una vez, y borrador() y enviado() son los nuevos", () => {
  const { una, otra } = dos(conPlanGenerado);
  assert.deepEqual(una.borrador(), revisarDesde(planEjemplo));   // ya calculado: releer tiene que olvidarlo
  otra.guardarBorrador({ ...otra.borrador(), nota: "de la otra" });
  assert.equal(una.releer(), true);
  assert.equal(una.borrador().nota, "de la otra");
  assert.equal(una.releer(), false);
  const nuevo = { ...planEjemplo, rev: planEjemplo.rev + 1, nota: "generada en la otra" };
  otra.generado(nuevo);
  assert.equal(una.releer(), true);
  assert.deepEqual(una.enviado(), nuevo);
  assert.deepEqual(una.borrador(), revisarDesde(nuevo));
  assert.equal(una.descartable(), false);
});

test("releer: después, guardar aquí no pisa lo de la otra", () => {
  const { a, una, otra } = dos(conPlanGenerado);
  otra.guardarBorrador({ ...otra.borrador(), nota: "de la otra" });
  una.releer();
  una.guardarFicha("c-mia", { n: "Mía", reg: "srp" });
  const d = JSON.parse(a.m.get(CLAVE));
  assert.equal(d.borrador.nota, "de la otra");
  assert.equal(d.biblioteca["c-mia"].n, "Mía");
});

test("releer: otra ventana lo borra → true una vez, y el almacén de aquí queda vacío sin escribir", () => {
  const { a, una } = dos(d => { d.generado(planEjemplo); d.guardarBorrador({ ...d.borrador(), nota: "x" }); });
  una.borrador();
  a.m.delete(CLAVE);
  assert.equal(una.releer(), true);
  assert.equal(una.vacio(), true);
  assert.equal(una.enviado(), null);
  assert.deepEqual(una.borrador().dias, []);
  assert.equal(una.borrador().id, una.id());
  assert.notEqual(una.id(), planEjemplo.id);
  assert.equal(una.releer(), false);
  assert.equal(a.m.size, 0);
});

test("releer: si no se pudo guardar, no se pierde lo que hay en memoria", () => {
  for (const preparar of [() => {}, conPlanGenerado]) {
    const a = falso();
    preparar(datosLibre(a, CLAVE, nada));
    let fallos = 0;
    const d = datosLibre(a, CLAVE, () => fallos++);
    a.setItem = () => { throw new Error("lleno"); };
    d.guardarBorrador({ ...d.borrador(), nota: "sin guardar" });
    assert.equal(fallos, 1);
    assert.equal(d.releer(), false);
    assert.equal(d.borrador().nota, "sin guardar");
  }
});

test("vacio: tener solo historial del móvil no cambia nada (sigue true)", () => {
  const d = datosLibre(falso(), CLAVE, nada);
  assert.equal(d.vacio(), true);
  d.importarMovil(estadoMovil(), "2026-12-15");
  assert.equal(d.vacio(), true);
});
