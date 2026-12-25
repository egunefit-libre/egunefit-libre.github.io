import { test } from "node:test";
import assert from "node:assert/strict";
import { ErrorPlan, validarPlan, validarEstado, TOPES, DESCANSO, completarBase, migrar, ErrorVersion, V_PLAN, migrarPlan, esObjeto } from "../nucleo/formato.js?v=0.9.3";
import * as formato from "../nucleo/formato.js?v=0.9.3";   // por espacio de nombres, como estado
import { aEnlace, deEnlace, planParaEnviar, aBase64url, mismoPlan } from "../nucleo/enlace.js";
import { leerArchivo, exportarCopia, exportarPlan, APP, exportarTabla } from "../nucleo/archivo.js";
import { estadoVacio, comparar, diferencias, aplicarPlan, volverAPlan, registrar, historialDe, tiempoDe, idPropio, textoSesion, recientes, registroDe, fichaDe, actualDe, seriesDe, conPautaActual, segDe, repsDe, rellenoDe, estaHecho, diaQueToca } from "../nucleo/estado.js";
import * as estado from "../nucleo/estado.js";   // por espacio de nombres: lo que falte no tumba el archivo
import { fueraDeTopes, nuevoId, urlVideo, moverEjercicio, pasoEjercicio, idYouTube, conTexto } from "../nucleo/edicion.js";
import { BIBLIOTECA } from "../nucleo/biblioteca.js";
import { slug } from "../comun/texto.js";
import { planEjemplo } from "./plan-ejemplo.js";
import { ID_MALO, OTROS_MALOS, ID_LARGO, SITIOS_PLAN, conFicha } from "./ids-malos.js";
import { PLAN_MALOS, PLAN_NUMERO_LARGO, PLAN_BUENOS, ESTADO_MALOS, ESTADO_BUENOS, conInf } from "./tipos-malos.js";

const rechaza = p => assert.rejects(p, ErrorPlan);

// ---------- enlace ----------

test("enlace: acepta entero, con # o sin #", async () => {
  const e = await aEnlace(planEjemplo);
  assert.deepEqual(await deEnlace("https://ejemplo.github.io/app/#" + e), planEjemplo);
  assert.deepEqual(await deEnlace("#" + e), planEjemplo);
  assert.deepEqual(await deEnlace(e), planEjemplo);
  assert.deepEqual(await deEnlace("  " + e + "\n"), planEjemplo);
});

test("enlace: tamaño del plan de ejemplo", async () => {
  const e = await aEnlace(planEjemplo);
  console.log("Tamaño del enlace del plan de ejemplo:", e.length, "caracteres");
  assert.ok(e.length < 7000);
});

test("enlace cortado (al final o por la mitad) → ErrorPlan", async () => {
  const e = await aEnlace(planEjemplo);
  for (const fin of [e.length - 1, e.length - 2, e.length - 5, e.length - 20, Math.floor(e.length / 2)]) await rechaza(deEnlace(e.slice(0, fin)));
});

test("enlace con un carácter cambiado → ErrorPlan", async () => {
  const e = await aEnlace(planEjemplo);
  const i = Math.floor(e.length / 2);
  await rechaza(deEnlace(e.slice(0, i) + (e[i] === "A" ? "B" : "A") + e.slice(i + 1)));
});

test("enlace: texto sin prefijo → ErrorPlan", async () => {
  await rechaza(deEnlace("hola que tal"));
  await rechaza(deEnlace(""));
  await rechaza(deEnlace("https://ejemplo.com/#"));
  const e = await aEnlace(planEjemplo);
  await rechaza(deEnlace(e.slice(3)));
});

test("enlace: prefijo con basura → ErrorPlan", async () => {
  const e = await aEnlace(planEjemplo);
  await rechaza(deEnlace("#x" + e));
  await rechaza(deEnlace("p2." + e.slice(3)));
  await rechaza(deEnlace("p1.!!!no-es-base64***"));
  await rechaza(deEnlace("p1.AAAA"));
});

test("enlace: deEnlace valida el plan que lleva", async () => {
  await rechaza(deEnlace(await aEnlace({ v: 2 })));
});

// ---------- validarPlan y validarEstado ----------

test("validarPlan: el plan de ejemplo es válido", () => {
  validarPlan(planEjemplo);
});

test("validarPlan: lo que no es un plan → ErrorPlan", () => {
  const casos = {
    "no es objeto": () => null,
    "versión distinta": () => ({ v: 2 }),
    "array": () => [],
    "día nulo": p => { p.dias[0] = null; },
    "bloque nulo": p => { p.dias[0].bloques[0] = null; },
    "ejercicio nulo": p => { p.dias[0].bloques[0].ej[0] = null; },
    "id del prototipo": p => { p.dias[0].bloques[0].ej[0] = { id: "constructor" }; },
    "ejercicio sin ficha": p => { p.dias[0].bloques[0].ej.push({ id: "zz" }); },
    "rev string": p => { p.rev = "2"; },
    "rev decimal": p => { p.rev = 2.5; },
    "pesos ausente": p => { delete p.pesos; },
    "pesos array": p => { p.pesos = []; },
    "peso de un id sin ficha": p => { p.pesos.zz = { kg: 5, rev: 1 }; },
    "rev del peso no entera": p => { p.pesos.f1.rev = 1.5; },
    "ficha que no es objeto": p => { p.fichas.m1 = "x"; },
    "ficha sin n": p => { delete p.fichas.m1.n; },
    "alt que no es array": p => { p.fichas.f1.alt = "a1"; },
    "alt con id sin ficha": p => { p.fichas.f1.alt = ["nada"]; },
    "sin pautas": p => { delete p.pautas; },
    "pautas que no es array": p => { p.pautas = "x"; },
    "pauta sin texto": p => { p.pautas[0] = { t: "Ritmo" }; },
    "fecha mal formada": p => { p.fecha = "ayer"; },
    "fecha con día imposible": p => { p.fecha = "2026-13-45"; },
    "día sin n": p => { delete p.dias[0].n; },
  };
  for (const [nombre, romper] of Object.entries(casos)) {
    const p = structuredClone(planEjemplo);
    const r = romper(p), x = r === undefined ? p : r;
    assert.throws(() => validarPlan(x), ErrorPlan, nombre);
  }
});

test("validarEstado: válido; sin pesos o cambios, registro sin fecha o id, plan inválido → ErrorPlan", () => {
  validarEstado(estadoVacio());
  validarEstado({ ...estadoVacio(), plan: planEjemplo, registros: [{ fecha: "2026-11-20", id: "f1" }] });
  const sin = k => { const e = estadoVacio(); delete e[k]; return e; };
  assert.throws(() => validarEstado(sin("pesos")), ErrorPlan);
  assert.throws(() => validarEstado(sin("cambios")), ErrorPlan);
  assert.throws(() => validarEstado({ ...estadoVacio(), registros: [{ id: "f1" }] }), ErrorPlan);
  assert.throws(() => validarEstado({ ...estadoVacio(), registros: [{ fecha: "2026-11-20" }] }), ErrorPlan);
  assert.throws(() => validarEstado({ ...estadoVacio(), plan: { v: 1 } }), ErrorPlan);
});

test("validarEstado: registro con fecha mal formada o números que no lo son → ErrorPlan (también al leer una copia)", () => {
  const con = r => ({ ...estadoVacio(), registros: [r] });
  const bueno = { fecha: "2026-11-01", id: "f1", peso: 12.5, reps: 12, series: 3, esf: 7, min: 30 };
  validarEstado(con(bueno));
  assert.throws(() => validarEstado(con({ ...bueno, fecha: "2026/11/01" })), ErrorPlan);
  assert.throws(() => validarEstado(con({ ...bueno, reps: "12" })), ErrorPlan);
  assert.throws(() => validarEstado(con({ ...bueno, peso: NaN })), ErrorPlan);
  assert.throws(() => validarEstado(con({ ...bueno, series: null })), ErrorPlan);
  assert.throws(() => leerArchivo(exportarCopia(con({ ...bueno, reps: "12" }), "2026-11-21")), ErrorPlan);
});

test("validarEstado: tot y ps (series del día y de la pauta) numéricos → válido; texto, null o NaN → ErrorPlan; la copia los conserva", () => {
  const con = r => ({ ...estadoVacio(), registros: [r] });
  const bueno = { fecha: "2026-11-30", id: "f1", series: 2, tot: 4, ps: 3 };
  validarEstado(con(bueno));
  validarEstado(con({ fecha: "2026-11-30", id: "f1" }));
  for (const k of ["tot", "ps"]) {
    for (const malo of ["4", null, NaN, Infinity]) {
      assert.throws(() => validarEstado(con({ ...bueno, [k]: malo })), ErrorPlan, `${k}=${String(malo)}`);
    }
  }
  const leido = leerArchivo(exportarCopia(con(bueno), "2026-11-30"));
  assert.deepEqual(leido.estado.registros[0], bueno);
});

// ---------- comparar y diferencias ----------

test("comparar: primero, nuevo, igual, anterior, otro", () => {
  const p = planEjemplo;
  assert.equal(comparar(null, p), "primero");
  assert.equal(comparar(p, { ...p, rev: p.rev + 1 }), "nuevo");
  assert.equal(comparar(p, { ...p }), "igual");
  assert.equal(comparar(p, { ...p, rev: p.rev - 1 }), "anterior");
  assert.equal(comparar(p, { ...p, id: "otro" }), "otro");
  assert.equal(comparar(p, { ...p, id: "otro", rev: 1 }), "otro");
});

test("diferencias: entran, salen y solo los pesos que cambian", () => {
  const nuevo = structuredClone(planEjemplo); nuevo.rev = 3;
  nuevo.dias[1].bloques[2].ej.splice(3, 1);                                  // sale f8
  nuevo.dias[0].bloques[2].ej.push({ id: "a1", series: 3, reps: "10" });     // entra a1
  nuevo.pesos.a1 = { kg: 20, rev: 3 };                                       // peso nuevo; f1 (rev 2) y f5 (rev 1) no cuentan
  const d = diferencias(planEjemplo, nuevo);
  assert.deepEqual(d.entran, ["Sentadilla a caja"]);
  assert.deepEqual(d.salen, ["Elevación de talones"]);
  assert.deepEqual(d.pesos, [{ n: "Sentadilla a caja", peso: 20, estrena: true }]);
});

test("diferencias: estrena solo en el peso de un ejercicio que entra y no tenía", () => {
  const viejo = structuredClone(planEjemplo);
  viejo.pesos.a2 = { kg: 6, rev: 1 };   // con peso, aunque solo como alternativa
  viejo.pesos.a1 = undefined;
  delete viejo.pesos.a1;
  const nuevo = structuredClone(viejo); nuevo.rev = 3;
  nuevo.dias[0].bloques[2].ej.push({ id: "a1", series: 3, reps: "10" }, { id: "a2", series: 3, reps: "10" });
  nuevo.pesos.a1 = { kg: 20, rev: 3 };
  nuevo.pesos.a2 = { kg: 8, rev: 3 };
  nuevo.pesos.f2 = { kg: 10, rev: 3 };   // ya estaba en el plan, sin peso
  for (const vuelve of [false, true]) {
    const por = Object.fromEntries(diferencias(viejo, nuevo, vuelve).pesos.map(p => [p.n, p]));
    assert.equal(por["Sentadilla a caja"].estrena, true, `vuelve ${vuelve}`);
    assert.equal("estrena" in por["Press de pecho con banda"], false, `vuelve ${vuelve}`);
    assert.equal("estrena" in por["Press de pecho con mancuernas"], false, `vuelve ${vuelve}`);
  }
});

test("diferencias: planes iguales → nada", () => {
  const d = diferencias(planEjemplo, planEjemplo);
  assert.deepEqual(d.entran, []);
  assert.deepEqual(d.salen, []);
  assert.deepEqual(d.pesos, []);
});

test("diferencias: quien se salta una revisión ve el peso de la que se saltó", () => {
  const viejo = { ...structuredClone(planEjemplo), rev: 1 };
  const nuevo = structuredClone(planEjemplo); nuevo.rev = 3;
  nuevo.pesos = { f1: { kg: 12, rev: 1 }, f5: { kg: 10, rev: 2 } };
  assert.deepEqual(diferencias(viejo, nuevo).pesos, [{ n: "Zancada atrás", peso: 10 }]);
});

test("diferencias: un ejercicio que cambia de día no cuenta como entra/sale", () => {
  const nuevo = structuredClone(planEjemplo);
  const [mov] = nuevo.dias[2].bloques[0].ej.splice(1, 1); // m5 sale del día C
  nuevo.dias[0].bloques[0].ej.push(mov);
  const d = diferencias(planEjemplo, nuevo);
  assert.deepEqual(d.entran, []);
  assert.deepEqual(d.salen, []);
});

// ---------- aplicarPlan ----------

test("aplicarPlan: quita el `por` de los registros de hoy que ya no existen en el plan nuevo (no los de otros días)", () => {
  const e = { ...estadoVacio(), plan: planEjemplo, registros: [
    { fecha: "2026-12-15", rev: 2, id: "f1", por: "a1", series: 1 },
    { fecha: "2026-12-15", rev: 2, id: "f2", por: "a2", series: 1 },
    { fecha: "2026-12-14", rev: 2, id: "f1", por: "a1", series: 3 },
  ] };
  const nuevo = structuredClone(planEjemplo);
  nuevo.rev = 3;
  delete nuevo.fichas.a1;
  nuevo.fichas.f1.alt = [];
  nuevo.fichas.f5.alt = [];
  const r = aplicarPlan(e, nuevo, "2026-12-15").registros;
  assert.equal(r[0].por, undefined);
  assert.equal(r[0].series, 1);
  assert.equal(r[1].por, "a2");
  assert.equal(r[2].por, "a1");
});

test("aplicarPlan: primer plan, aplica todos los pesos del plan", () => {
  const e1 = aplicarPlan({ ...estadoVacio(), pesos: { f1: 10, f2: 15 } }, structuredClone(planEjemplo));
  assert.equal(e1.pesos.f1, 12);  // el plan pone 12
  assert.equal(e1.pesos.f5, 8);   // también el de una rev anterior: no hay plan guardado
  assert.equal(e1.pesos.f2, 15);  // sin peso en el plan: se queda el del móvil
});

test("aplicarPlan: peso con rev antigua no deshace el progreso; con rev nueva se aplica", () => {
  const nuevo = structuredClone(planEjemplo); nuevo.rev = 3;
  nuevo.pesos.f5 = { kg: 10, rev: 3 };
  const e1 = aplicarPlan({ ...estadoVacio(), plan: planEjemplo, pesos: { f1: 15, f5: 9 } }, nuevo);
  assert.equal(e1.pesos.f1, 15);  // f1 sigue con rev 2: quien prepara el plan no lo ha tocado, se queda el del móvil
  assert.equal(e1.pesos.f5, 10);  // rev 3: el plan lo cambia
});

test("aplicarPlan: quien se salta una revisión recibe el peso de la que se saltó", () => {
  const viejo = { ...structuredClone(planEjemplo), rev: 1 };
  const nuevo = structuredClone(planEjemplo); nuevo.rev = 3;
  nuevo.pesos = { f1: { kg: 12, rev: 1 }, f5: { kg: 10, rev: 2 } };
  const e1 = aplicarPlan({ ...estadoVacio(), plan: viejo, pesos: { f1: 15, f5: 9 } }, nuevo);
  assert.equal(e1.pesos.f1, 15);
  assert.equal(e1.pesos.f5, 10);
});

test("aplicarPlan: con un plan de otro id se aplican todos sus pesos, sin comparar revisiones", () => {
  const viejo = { ...structuredClone(planEjemplo), id: "otro0001abcd", rev: 9 };
  const nuevo = structuredClone(planEjemplo);
  nuevo.pesos = { f1: { kg: 12, rev: 1 }, f5: { kg: 10, rev: 1 } };
  const e1 = aplicarPlan({ ...estadoVacio(), plan: viejo, pesos: { f1: 15, f5: 9, f2: 7 } }, nuevo);
  assert.deepEqual(e1.pesos, { f1: 12, f5: 10, f2: 7 });   // f2 no viene en el plan: se queda el del móvil
  assert.deepEqual(diferencias(viejo, nuevo).pesos.map(x => x.peso), [12, 10]);
});

test("aplicarPlan: olvida el cambio fijo si la alternativa ya no está", () => {
  const nuevo = structuredClone(planEjemplo); nuevo.rev = 3;
  nuevo.fichas.f1.alt = [];
  const e1 = aplicarPlan({ ...estadoVacio(), plan: planEjemplo, cambios: { f1: "a1", f2: "a2" } }, nuevo);
  assert.deepEqual(e1.cambios, { f2: "a2" });
});

test("aplicarPlan: conserva el historial y guarda el plan", () => {
  const nuevo = { ...structuredClone(planEjemplo), rev: 3 };
  const e0 = { ...estadoVacio(), plan: planEjemplo, registros: [{ fecha: "2026-11-10", rev: 2, id: "f1", peso: 10 }] };
  const e1 = aplicarPlan(e0, nuevo);
  assert.deepEqual(e1.registros, e0.registros);
  assert.equal(e1.plan, nuevo);
});

test("aplicarPlan: olvida cambios de ejercicios que ya no están y mantiene los demás", () => {
  const nuevo = structuredClone(planEjemplo);
  nuevo.dias[1].bloques[2].ej.splice(0, 1);   // sale f5
  const e0 = { ...estadoVacio(), plan: planEjemplo, cambios: { f1: "a1", f5: "a1" } };
  const e1 = aplicarPlan(e0, nuevo);
  assert.deepEqual(e1.cambios, { f1: "a1" });
});

test("aplicarPlan: guarda el nombre de las fichas que salen, acumulado con los anteriores, y no los de las que siguen", () => {
  const nuevo = structuredClone(planEjemplo);
  const nombreF5 = planEjemplo.fichas.f5.n;
  delete nuevo.fichas.f5;
  nuevo.dias[1].bloques[2].ej.splice(0, 1);   // sale f5
  const e0 = { ...estadoVacio(), plan: planEjemplo, nombres: { x9: "Antiguo" } };
  const e1 = aplicarPlan(e0, nuevo);
  assert.deepEqual(e1.nombres, { x9: "Antiguo", f5: nombreF5 });
});

test("aplicarPlan: sin plan anterior, nombres queda vacío", () => {
  assert.deepEqual(aplicarPlan(estadoVacio(), structuredClone(planEjemplo)).nombres, {});
});

test("aplicarPlan: no muta el estado original", () => {
  const e0 = { ...estadoVacio(), plan: planEjemplo, pesos: { f2: 15 }, cambios: { f1: "a1" } };
  const copia = structuredClone(e0);
  aplicarPlan(e0, structuredClone(planEjemplo));
  assert.deepEqual(e0, copia);
});

// ---------- volverAPlan ----------

// En el móvil, la revisión 3; se vuelve a la 2 (planEjemplo: f1 12 kg, f5 8 kg).
const enLa3 = mas => ({ ...estadoVacio(), plan: { ...structuredClone(planEjemplo), rev: 3, pesos: { f1: { kg: 12, rev: 2 }, f5: { kg: 10, rev: 3 } } },
  pesos: { f1: 15, f5: 9, f2: 7 }, ...mas });

test("volverAPlan: aplica el peso distinto entre los dos planes; el igual conserva el del móvil", () => {
  const e1 = volverAPlan(enLa3(), structuredClone(planEjemplo), "2026-12-15");
  assert.deepEqual(e1.pesos, { f1: 15, f5: 8, f2: 7 });   // f1: 12 en los dos; f5: 10 → 8; f2: en ninguno
  assert.equal(e1.plan.rev, 2);
});

test("volverAPlan: con la misma revisión y otro contenido, también se aplica el peso distinto", () => {
  const otra = structuredClone(planEjemplo);
  otra.pesos = { f1: { kg: 14, rev: 2 }, f5: { kg: 10, rev: 2 } };
  const e0 = enLa3({ plan: { ...structuredClone(planEjemplo), pesos: { f1: { kg: 12, rev: 2 }, f5: { kg: 10, rev: 2 } } } });
  assert.deepEqual(volverAPlan(e0, otra, "2026-12-15").pesos, { f1: 14, f5: 9, f2: 7 });
});

test("volverAPlan: se aplica el peso de un ejercicio que el plan anterior no llevaba", () => {
  const aceptado = structuredClone(planEjemplo);
  aceptado.pesos.f2 = { kg: 20, rev: 1 };
  assert.equal(volverAPlan(enLa3(), aceptado, "2026-12-15").pesos.f2, 20);
});

test("volverAPlan: desde baja a la revisión aceptada y lo que se registre con ella rellena reps", () => {
  const e0 = enLa3({ desde: { f1: 3, f2: 3, f3: 1 } });
  e0.plan.dias[0].bloques[2].ej[0].reps = "12";   // la pauta de f1 cambia al volver
  const e1 = volverAPlan(e0, structuredClone(planEjemplo), "2026-12-15");
  assert.deepEqual(e1.desde, { f1: 2, f2: 2, f3: 1 });
  const [f1, f2] = planEjemplo.dias[0].bloques[2].ej;
  let e2 = registrar(e1, "2026-12-15", { id: "f1", series: 1, reps: 9 });
  e2 = registrar(e2, "2026-12-15", { id: "f2", series: 1, reps: 6 });
  assert.equal(repsDe(e2, f1, "f1"), 9);
  assert.equal(repsDe(e2, f2, "f2"), 6);
});

test("diferencias con vuelve: los pesos con otro kg que en el plan que había, sin mirar su revisión", () => {
  const viejo = enLa3().plan, aceptado = structuredClone(planEjemplo);
  aceptado.pesos.f2 = { kg: 20, rev: 1 };   // el plan que había no lo llevaba
  assert.deepEqual(diferencias(viejo, aceptado).pesos, []);   // ninguno es posterior a la revisión 3
  assert.deepEqual(diferencias(viejo, aceptado, true).pesos, [{ n: "Zancada atrás", peso: 8 }, { n: "Press de pecho con mancuernas", peso: 20 }]);
});

test("diferencias con vuelve: dice los pesos que volverAPlan pone", () => {
  const e0 = enLa3({ pesos: { f1: 99, f5: 99, f2: 99 } }), aceptado = structuredClone(planEjemplo);
  aceptado.pesos.f2 = { kg: 20, rev: 1 };
  const puestos = Object.entries(volverAPlan(e0, aceptado, "2026-12-15").pesos).filter(([, kg]) => kg !== 99)
    .map(([id, peso]) => ({ n: aceptado.fichas[id].n, peso }));
  const orden = l => l.toSorted((a, b) => a.n.localeCompare(b.n));
  assert.deepEqual(orden(diferencias(e0.plan, aceptado, true).pesos), orden(puestos));
});

test("volverAPlan: el estado que deja es válido y no muta ni el estado ni el plan", () => {
  const e0 = enLa3({ desde: { f1: 3 }, registros: [{ fecha: "2026-12-10", rev: 3, id: "f1", series: 3, reps: 10, peso: 15 }] });
  const aceptado = structuredClone(planEjemplo);
  const copia = structuredClone(e0), copiaPlan = structuredClone(aceptado);
  const e1 = volverAPlan(e0, aceptado, "2026-12-15");
  validarEstado(e1);
  assert.deepEqual(e1.registros, e0.registros);
  assert.deepEqual(e0, copia);
  assert.deepEqual(aceptado, copiaPlan);
});

// ---------- registrar ----------

test("registrar: añade con fecha y rev del plan", () => {
  const e0 = { ...estadoVacio(), plan: planEjemplo };
  const e1 = registrar(e0, "2026-11-20", { id: "f1", series: 3, reps: 10, peso: 12 });
  assert.deepEqual(e1.registros, [{ fecha: "2026-11-20", rev: 2, id: "f1", series: 3, reps: 10, peso: 12 }]);
});

test("registrar: mismo ejercicio y día sustituye; otro día o ejercicio añade", () => {
  let e = { ...estadoVacio(), plan: planEjemplo };
  e = registrar(e, "2026-11-20", { id: "f1", peso: 12 });
  e = registrar(e, "2026-11-20", { id: "f1", peso: 14 });
  assert.equal(e.registros.length, 1);
  assert.equal(e.registros[0].peso, 14);
  e = registrar(e, "2026-11-20", { id: "f2", peso: 5 });
  e = registrar(e, "2026-11-22", { id: "f1", peso: 14 });
  assert.equal(e.registros.length, 3);
});

test("registrar: actualiza el peso; con alternativa (por), el de la alternativa", () => {
  const e0 = { ...estadoVacio(), plan: planEjemplo, pesos: { f1: 10 } };
  const e1 = registrar(e0, "2026-11-20", { id: "f1", peso: 12 });
  assert.equal(e1.pesos.f1, 12);
  const e2 = registrar(e0, "2026-11-20", { id: "f1", por: "a1", peso: 30 });
  assert.equal(e2.pesos.f1, 10);
  assert.equal(e2.pesos.a1, 30);
  const e3 = registrar(e0, "2026-11-20", { id: "f1", hecho: true });
  assert.equal(e3.pesos.f1, 10);
});

test("registrar: no muta el original", () => {
  const e0 = { ...estadoVacio(), plan: planEjemplo, pesos: { f1: 10 }, registros: [{ fecha: "2026-11-20", rev: 2, id: "f1", peso: 10 }] };
  const copia = structuredClone(e0);
  registrar(e0, "2026-11-20", { id: "f1", peso: 12 });
  assert.deepEqual(e0, copia);
});

// ---------- historialDe ----------

test("historialDe: más reciente primero y límite n", () => {
  let e = { ...estadoVacio(), plan: planEjemplo };
  for (const f of ["2026-11-05", "2026-11-20", "2026-11-12", "2026-11-26", "2026-11-01"]) e = registrar(e, f, { id: "f1", peso: 1 });
  e = registrar(e, "2026-11-30", { id: "f2", peso: 1 });
  assert.deepEqual(historialDe(e, "f1").map(r => r.fecha), ["2026-11-26", "2026-11-20", "2026-11-12"]);
  assert.deepEqual(historialDe(e, "f1", 2).map(r => r.fecha), ["2026-11-26", "2026-11-20"]);
  assert.equal(historialDe(e, "f1", 10).length, 5);
  assert.deepEqual(historialDe(e, "zz"), []);
});

// ---------- copia y archivo ----------

test("copia: ida y vuelta", () => {
  let e = aplicarPlan(estadoVacio(), planEjemplo);
  e = registrar(e, "2026-11-20", { id: "f1", peso: 12 });
  const r = leerArchivo(exportarCopia(e, "2026-11-21"));
  assert.equal(r.tipo, "copia");
  assert.equal(r.fecha, "2026-11-21");
  assert.deepEqual(r.estado, e);
});

test("copia sin plan: se lee", () => {
  const r = leerArchivo(exportarCopia(estadoVacio(), "2026-11-21"));
  assert.deepEqual(r.estado, estadoVacio());
});

test("plan: ida y vuelta", () => {
  assert.deepEqual(leerArchivo(exportarPlan(planEjemplo)), { tipo: "plan", plan: planEjemplo });
});

test("archivo: JSON roto, app distinta, tipo desconocido → ErrorPlan", () => {
  assert.throws(() => leerArchivo("{no es json"), ErrorPlan);
  assert.throws(() => leerArchivo(""), ErrorPlan);
  assert.throws(() => leerArchivo("null"), ErrorPlan);
  assert.throws(() => leerArchivo(JSON.stringify({ app: "otra", tipo: "plan", plan: planEjemplo })), ErrorPlan);
  assert.throws(() => leerArchivo(JSON.stringify({ app: APP, tipo: "raro" })), ErrorPlan);
});

test("archivo: copia inválida (sin registros, sin estado, plan roto) o plan roto → ErrorPlan", () => {
  const copia = estado => JSON.stringify({ app: APP, tipo: "copia", fecha: "2026-11-21", estado });
  assert.throws(() => leerArchivo(copia({ v: 1, plan: null, pesos: {}, cambios: {} })), ErrorPlan);
  assert.throws(() => leerArchivo(copia({ v: 1, registros: [] })), ErrorPlan);
  assert.throws(() => leerArchivo(copia(undefined)), ErrorPlan);
  assert.throws(() => leerArchivo(copia({ ...estadoVacio(), plan: { v: 1 } })), ErrorPlan);
  assert.throws(() => leerArchivo(exportarPlan({ v: 1 })), ErrorPlan);
});

const CABECERA = "Fecha;Revisión del plan;Ejercicio;En lugar de;Series;Reps;Peso (kg);Tiempo (s);Esfuerzo;Me duele;Nota";

const nom = id => ({ e1: "Sentadilla", e2: "Remo" })[id] ?? id;

const tabla = registros => exportarTabla({ ...estadoVacio(), registros }, nom);

test("tabla: BOM, cabecera fija con ; y líneas con \\r\\n; sin registros, solo eso", () => {
  const t = tabla([]);
  assert.equal(t, "﻿" + CABECERA + "\r\n");
  assert.equal(tabla([{ fecha: "2026-11-20", id: "e1", series: 1 }]).split("\r\n").length, 3);   // cabecera, fila y final vacío
});

test("tabla: fila normal con coma decimal y vacíos; alternativa; hecho, dolor y tiempo", () => {
  const filas = tabla([
    { fecha: "2026-11-20", rev: 1, id: "e1", series: 3, reps: 10, peso: 22.5, esf: 7 },
    { fecha: "2026-11-21", id: "e1", por: "e2", series: 2 },
    { fecha: "2026-11-22", id: "e1", hecho: true, dolor: true, seg: 90 },
  ]).split("\r\n");
  assert.equal(filas[1], "2026-11-20;1;Sentadilla;;3;10;22,5;;7;;");
  assert.equal(filas[2], "2026-11-21;;Remo;Sentadilla;2;;;;;;");
  assert.equal(filas[3], "2026-11-22;;Sentadilla;;hecho;;;90;;sí;");
});

test("tabla: filtra lo vacío y ordena por fecha, dentro del día en el orden en que están", () => {
  const filas = tabla([
    { fecha: "2026-11-21", id: "e2", series: 1 },
    { fecha: "2026-11-20", id: "e1", peso: 10 },   // solo peso: fuera
    { fecha: "2026-11-20", id: "e2", series: 2 },
    { fecha: "2026-11-20", id: "e1", nota: "ok" },
  ]).split("\r\n").slice(1, -1);
  assert.deepEqual(filas.map(f => f.split(";").filter((_, i) => i === 0 || i === 2).join(" ")),
    ["2026-11-20 Remo", "2026-11-20 Sentadilla", "2026-11-21 Remo"]);
});

test("tabla: notas con ; comillas o salto van entre comillas; con - o = llevan un espacio delante", () => {
  const t = tabla([
    { fecha: "2026-11-20", id: "e1", nota: 'dijo "no"; paró\nluego' },
    { fecha: "2026-11-21", id: "e1", nota: "-2 kg" },
    { fecha: "2026-11-22", id: "e1", nota: "=SUMA(1)" },
  ]);
  assert.ok(t.includes(';"dijo ""no""; paró\nluego"\r\n'));
  assert.ok(t.includes("2026-11-21;;Sentadilla;;;;;;;; -2 kg\r\n"));
  assert.ok(t.includes("2026-11-22;;Sentadilla;;;;;;;; =SUMA(1)\r\n"));
});

test("tabla: Revisión del plan es la segunda columna; rev 0 se escribe, sin rev queda vacía, con alternativa va la del registro", () => {
  const filas = tabla([
    { fecha: "2026-11-20", rev: 0, id: "e1", series: 1 },
    { fecha: "2026-11-21", rev: 12, id: "e1", por: "e2", series: 1 },
    { fecha: "2026-11-22", id: "e1", series: 1 },
  ]).split("\r\n").map(f => f.split(";"));
  assert.equal(filas[0][1], "Revisión del plan");
  assert.equal(filas[1][1], "0");
  assert.equal(filas[2][1], "12");
  assert.equal(filas[3][1], "");
  assert.ok(filas.slice(0, 4).every(f => f.length === 11));
});

test("tabla: el orden dentro del día se mantiene con revisiones distintas y no se muta el estado", () => {
  const registros = [
    { fecha: "2026-11-21", rev: 2, id: "e2", series: 1 },
    { fecha: "2026-11-21", rev: 1, id: "e1", series: 1 },
  ];
  const estado = { ...estadoVacio(), registros };
  const antes = JSON.parse(JSON.stringify(estado));
  const filas = exportarTabla(estado, nom).split("\r\n").slice(1, -1);
  assert.deepEqual(filas.map(f => f.split(";").slice(0, 3).join(" ")), ["2026-11-21 2 Remo", "2026-11-21 1 Sentadilla"]);
  assert.deepEqual(estado, antes);
});

test("tabla: un registro con tot y ps usa series (las hechas) en la columna Series, no tot", () => {
  const fila = tabla([{ fecha: "2026-11-20", rev: 3, id: "e1", series: 2, tot: 4, ps: 3 }]).split("\r\n")[1];
  assert.equal(fila, "2026-11-20;3;Sentadilla;;2;;;;;;");
});

// ---------- fueraDeTopes ----------

test("fueraDeTopes: el plan de ejemplo cumple", () => {
  assert.deepEqual(fueraDeTopes(planEjemplo), []);
});

test("fueraDeTopes: nombre > 40 y nota > 280", () => {
  for (const [campo, tope] of [["cli", TOPES.nombre], ["nota", TOPES.nota]]) {
    const p = structuredClone(planEjemplo); p[campo] = "x".repeat(tope + 1);
    assert.equal(fueraDeTopes(p).length, 1, campo);
    p[campo] = "x".repeat(tope);
    assert.deepEqual(fueraDeTopes(p), [], campo);
  }
});

test("fueraDeTopes: más de 7 días", () => {
  const p = structuredClone(planEjemplo);
  while (p.dias.length < TOPES.dias) p.dias.push(structuredClone(p.dias[0]));
  assert.deepEqual(fueraDeTopes(p), []);
  p.dias.push(structuredClone(p.dias[0]));
  assert.equal(fueraDeTopes(p).length, 1);
});

test("fueraDeTopes: más de TOPES.ejercicios en un día", () => {
  const p = structuredClone(planEjemplo);
  const bloque = p.dias[0].bloques[0];
  while (p.dias[0].bloques.flatMap(b => b.ej).length < TOPES.ejercicios) bloque.ej.push({ id: "m1" });
  assert.deepEqual(fueraDeTopes(p), []);
  bloque.ej.push({ id: "m1" });
  assert.equal(fueraDeTopes(p).length, 1);
});

test("fueraDeTopes: más de 10 series", () => {
  const p = structuredClone(planEjemplo); p.dias[0].bloques[2].ej[0].series = TOPES.series;
  assert.deepEqual(fueraDeTopes(p), []);
  p.dias[0].bloques[2].ej[0].series = TOPES.series + 1;
  assert.equal(fueraDeTopes(p).length, 1);
});

test("fueraDeTopes: TOPES.ejercicios es 30, TOPES.pautas 15 y TOPES.pauta 1000", () => {
  assert.equal(TOPES.ejercicios, 30);
  assert.equal(TOPES.pautas, 15);
  assert.equal(TOPES.pauta, 1000);
});

test("fueraDeTopes: 30 ejercicios en un día → sin aviso; 31 → aviso", () => {
  const p = structuredClone(planEjemplo);
  const bloque = p.dias[0].bloques[0];
  while (p.dias[0].bloques.flatMap(b => b.ej).length < 30) bloque.ej.push({ id: "m1" });
  assert.deepEqual(fueraDeTopes(p), []);
  bloque.ej.push({ id: "m1" });
  assert.equal(fueraDeTopes(p).length, 1);
});

test("fueraDeTopes: 15 pautas → sin aviso; 16 → un aviso con «Más de 15 pautas»", () => {
  const p = structuredClone(planEjemplo);
  p.pautas = Array.from({ length: 15 }, (_, i) => ({ t: `P${i + 1}`, x: "texto" }));
  assert.deepEqual(fueraDeTopes(p), []);
  p.pautas.push({ t: "P16", x: "texto" });
  const f = fueraDeTopes(p);
  assert.equal(f.length, 1);
  assert.match(f[0], /Más de 15 pautas/);
});

test("fueraDeTopes: pauta de 1000 caracteres → sin aviso; 1001 → aviso con su título (o «Pauta N») y «de más de 1000 caracteres»", () => {
  const p = structuredClone(planEjemplo);
  p.pautas = [{ t: "Ritmo", x: "a".repeat(1000) }];
  assert.deepEqual(fueraDeTopes(p), []);
  p.pautas = [{ t: "Ritmo", x: "a".repeat(1001) }];
  let f = fueraDeTopes(p);
  assert.equal(f.length, 1);
  assert.match(f[0], /Ritmo/);
  assert.match(f[0], /de más de 1000 caracteres/);
  p.pautas = [{ t: "Corta", x: "a" }, { t: "  ", x: "a".repeat(1001) }];
  f = fueraDeTopes(p);
  assert.equal(f.length, 1);
  assert.match(f[0], /Pauta 2/);
  assert.match(f[0], /de más de 1000 caracteres/);
});

test("fueraDeTopes: plan sin nota ni series no falla", () => {
  const p = structuredClone(planEjemplo); delete p.nota; delete p.dias[0].bloques[2].ej[0].series;
  assert.deepEqual(fueraDeTopes(p), []);
});

// ---------- nuevoId ----------

test("nuevoId: 12 caracteres y distintos en 1000 llamadas", () => {
  const ids = Array.from({ length: 1000 }, nuevoId);
  assert.ok(ids.every(i => /^[0-9a-z]{12}$/.test(i)), "formato de 12 caracteres [0-9a-z]");
  assert.equal(new Set(ids).size, 1000);
});

test("validarPlan: peso con kg no numérico o de una revisión futura → ErrorPlan", () => {
  for (const x of [{ kg: "12", rev: 1 }, { kg: null, rev: 1 }, { kg: 12, rev: planEjemplo.rev + 1 }]) {
    const p = structuredClone(planEjemplo); p.pesos.f1 = x;
    assert.throws(() => validarPlan(p), ErrorPlan);
  }
});

// ---------- des (descanso entre series) ----------

test("DESCANSO: vale 60 segundos", () => {
  assert.equal(DESCANSO, 60);
});

test("validarPlan: des entero >= 0 (0, 90) es válido; sin des también", () => {
  for (const des of [0, 90]) {
    const p = structuredClone(planEjemplo); p.dias[0].bloques[2].ej[0].des = des;
    validarPlan(p);
  }
  const p = structuredClone(planEjemplo); delete p.dias[0].bloques[2].ej[0].des;
  validarPlan(p);
});

test("validarPlan: des negativo, decimal, texto o null → ErrorPlan", () => {
  for (const des of [-1, 1.5, "60", null]) {
    const p = structuredClone(planEjemplo); p.dias[0].bloques[2].ej[0].des = des;
    assert.throws(() => validarPlan(p), ErrorPlan, String(des));
  }
});

test("enlace: des hace ida y vuelta", async () => {
  const p = structuredClone(planEjemplo);
  p.dias[0].bloques[2].ej[0].des = 90;
  p.dias[0].bloques[2].ej[1].des = 0;
  const r = await deEnlace(await aEnlace(p));
  assert.equal(r.dias[0].bloques[2].ej[0].des, 90);
  assert.equal(r.dias[0].bloques[2].ej[1].des, 0);
  assert.deepEqual(r, p);
});

// ---------- tiempo, ejercicios propios y seg ----------

test("tiempoDe: minutos, segundos, rangos y decimales → segundos de partida", () => {
  const casos = {
    "8-12 min": 480, "20-30 s": 20, "1,5 min": 90, "8 a 12 min": 480, "30 seg": 30,
    "45 segundos": 45, "10 minutos": 600, "8 sentadillas": 0, "": 0, "2 min de calentamiento": 120,
    "10 sólo": 0, "10 sólo 20 s": 20, "5 mínimo": 0, "30 segundos.": 30,
  };
  for (const [desc, seg] of Object.entries(casos)) assert.equal(tiempoDe(desc), seg, JSON.stringify(desc));
  assert.equal(tiempoDe(undefined), 0);
});

test("tiempoDe: comillas, reloj, horas y abreviaturas", () => {
  const casos = {
    '30"': 30, "30”": 30, "30''": 30, '20-30"': 20, "10'": 600, "10’": 600, "8-10'": 480, "1'30\"": 90, "1'30": 90,
    "1:30": 90, "0:45": 45, "10:00": 600, "1:30 min": 90, "1:30-2:00": 90, "3 series de 1:30": 90,
    "1 h": 3600, "1 hora": 3600, "1,5 h": 5400, "1-2 horas": 3600, "1:30 h": 5400, "30 segs": 30, "10 mins": 600,
  };
  for (const [desc, seg] of Object.entries(casos)) assert.equal(tiempoDe(desc), seg, JSON.stringify(desc));
});

test("tiempoDe: suma las unidades seguidas, de mayor a menor", () => {
  const casos = {
    "1 min 30 s": 90, "1 min y 30 s": 90, "1min30s": 90, "1 h 15 min": 4500, "1 h 10 min 5 s": 4205,
    "30 s - 1 min": 30, "20 s 10 s": 20, "10 min, 30 s de pausa": 600,
  };
  for (const [desc, seg] of Object.entries(casos)) assert.equal(tiempoDe(desc), seg, JSON.stringify(desc));
});

test("tiempoDe: lo que no es una duración da 0 y no tapa a la que sí", () => {
  const casos = {
    "10": 0, "30-60": 0, '10 "lentas"': 0, "5:30/km": 0, "20 min a 5:30/km": 1200, "20 min a 5:30": 1200,
    "a 5:30/km 20 min": 1200, "1:75": 0, "1:30:00": 0, "8 hombros": 0, "2 minibandas": 0,
  };
  for (const [desc, seg] of Object.entries(casos)) assert.equal(tiempoDe(desc), seg, JSON.stringify(desc));
});

test("tiempoDe: ni intervalos, ni ritmos, ni números entre comillas; «1h30» son 90 min", () => {
  const casos = {
    "30:30": 0, "8 x 40:20": 0, "20:10": 0, "20:00": 1200, "19:30": 1170, "30:30 s": 30,
    "5'30\"/km": 0, "5'30/km": 0, "5:30 min/km": 0, "ritmo 5:30 min/km, 20 min": 1200, "20 min a 5 min/km": 1200, "1:30/lado": 90, "2 min/lado": 120,
    "Nivel \"3\", 40 s": 40, "fase '2' 30 s": 30, "nivel '25' 30 s": 30, "\"3 min\"": 180,
    "1 h 30": 5400, "1h30": 5400, "1h30min": 5400, "2x1'30\"": 90,
  };
  for (const [desc, seg] of Object.entries(casos)) assert.equal(tiempoDe(desc), seg, JSON.stringify(desc));
});

test("urlVideo: YouTube rehecho desde su id; otro http(s) igual; lo demás → vacío", () => {
  const yt = "https://www.youtube.com/watch?v=abcDEF12345";
  for (const u of ["https://youtu.be/abcDEF12345", "https://www.youtube.com/watch?v=abcDEF12345&t=5", "https://youtube.com/shorts/abcDEF12345", "youtu.be/abcDEF12345", "www.youtube.com/watch?v=abcDEF12345"]) {
    assert.equal(urlVideo(u), yt, u);
  }
  assert.equal(urlVideo("https://vimeo.com/123"), "https://vimeo.com/123");
  assert.equal(urlVideo("HTTPS://vimeo.com/123"), "HTTPS://vimeo.com/123");
  for (const u of ["javascript:alert(1)", "data:text/html,<b>hola</b>", "vimeo.com/123", "", undefined]) {
    assert.equal(urlVideo(u), "", String(u));
  }
  assert.equal(urlVideo("javascript:alert(1)//?v=abcDEF12345"), yt);
});

test("idPropio: prefijo c-, sin tildes ni mayúsculas, espacios a guiones; sin letras ni números → vacío", () => {
  assert.equal(idPropio("Press en Máquina"), "c-press-en-maquina");
  assert.equal(idPropio("  Remo  con banda "), "c-remo-con-banda");
  assert.ok(!idPropio("💪"));
  assert.equal(idPropio("PRESS en maquina"), idPropio("préss EN máquina"));
});

test("validarEstado: seg numérico sí, seg texto → ErrorPlan", () => {
  const con = r => ({ ...estadoVacio(), registros: [r] });
  validarEstado(con({ fecha: "2026-11-24", id: "k1", seg: 30 }));
  assert.throws(() => validarEstado(con({ fecha: "2026-11-24", id: "k1", seg: "30" })), ErrorPlan);
});

test("validarEstado: propios válidos; reg desconocido, sin n, sin o o que no son objeto → ErrorPlan; sin propios, válido", () => {
  const con = propios => ({ ...estadoVacio(), propios });
  validarEstado(con({ "c-x": { n: "X", reg: "srp", o: "f1" } }));
  validarEstado(estadoVacio());
  assert.throws(() => validarEstado(con({ "c-x": { n: "X", reg: "xx", o: "f1" } })), ErrorPlan);
  assert.throws(() => validarEstado(con({ "c-x": { reg: "srp", o: "f1" } })), ErrorPlan);
  assert.throws(() => validarEstado(con({ "c-x": { n: "X", reg: "srp" } })), ErrorPlan);
  assert.throws(() => validarEstado(con({ "c-x": "X" })), ErrorPlan);
  assert.throws(() => validarEstado(con({ "c-x": null })), ErrorPlan);
  assert.throws(() => validarEstado(con([])), ErrorPlan);
});

test("aplicarPlan: el cambio fijo a un ejercicio propio se conserva mientras siga el del plan, y se olvida si f1 sale", () => {
  const propios = { "c-x": { n: "X", reg: "srp", o: "f1" } };
  const e0 = { ...estadoVacio(), plan: planEjemplo, cambios: { f1: "c-x" }, propios };
  const nuevo = structuredClone(planEjemplo); nuevo.rev = 3;
  const e1 = aplicarPlan(e0, nuevo);
  assert.deepEqual(e1.cambios, { f1: "c-x" });
  assert.deepEqual(e1.propios, propios);
  const sinF1 = structuredClone(nuevo);
  for (const d of sinF1.dias) for (const b of d.bloques) b.ej = b.ej.filter(e => e.id !== "f1");
  const e2 = aplicarPlan(e0, sinF1);
  assert.deepEqual(e2.cambios, {});
  assert.deepEqual(e2.propios, propios);
});

// El cambio fijo a OTRA ficha de los días (elegida por nombre desde la biblioteca): f3 → f1, sin que f1 sea alt de f3.
const sinDeLosDias = (p, id) => { for (const d of p.dias) for (const b of d.bloques) b.ej = b.ej.filter(e => e.id !== id); };

test("aplicarPlan: el cambio fijo a otra ficha de los días se conserva mientras las dos sigan en los días", () => {
  const nuevo = structuredClone(planEjemplo); nuevo.rev = 3;
  validarPlan(nuevo);
  const e1 = aplicarPlan({ ...estadoVacio(), plan: planEjemplo, cambios: { f3: "f1" } }, nuevo);
  assert.deepEqual(e1.cambios, { f3: "f1" });
});

test("aplicarPlan: el cambio fijo a otra ficha se olvida si esa ficha sale del plan", () => {
  const nuevo = structuredClone(planEjemplo); nuevo.rev = 3;
  sinDeLosDias(nuevo, "f1");
  delete nuevo.fichas.f1; delete nuevo.pesos.f1;
  validarPlan(nuevo);
  const e1 = aplicarPlan({ ...estadoVacio(), plan: planEjemplo, cambios: { f3: "f1" } }, nuevo);
  assert.deepEqual(e1.cambios, {});
});

test("aplicarPlan: el cambio fijo a otra ficha se olvida si esa ficha queda solo como alternativa de otro ejercicio", () => {
  const nuevo = structuredClone(planEjemplo); nuevo.rev = 3;
  sinDeLosDias(nuevo, "f1");
  nuevo.fichas.f2.alt = ["a2", "f1"];   // f1 sigue en fichas, pero solo como alt de f2
  validarPlan(nuevo);
  const e1 = aplicarPlan({ ...estadoVacio(), plan: planEjemplo, cambios: { f3: "f1" } }, nuevo);
  assert.deepEqual(e1.cambios, {});
});

// Plan siguiente: cambia lo que haga `f` sobre una copia, con rev + 1.
const siguiente = f => { const p = structuredClone(planEjemplo); p.rev += 1; f(p); return p; };

const ejDe = (p, id) => p.dias.flatMap(d => d.bloques.flatMap(b => b.ej)).filter(e => e.id === id);

// ---------- aplicarPlan: desde (pauta cambiada) ----------

test("aplicarPlan desde: primer plan, sin entradas nuevas", () => {
  assert.deepEqual(aplicarPlan(estadoVacio(), structuredClone(planEjemplo)).desde, {});
  assert.deepEqual(aplicarPlan({ ...estadoVacio(), desde: { f1: 1 } }, structuredClone(planEjemplo)).desde, { f1: 1 });
});

test("aplicarPlan desde: cambia reps o desc → desde[id] = rev nuevo; el resto, sin entrada", () => {
  const e1 = aplicarPlan(estadoVacio(), structuredClone(planEjemplo));
  const p2 = siguiente(p => { ejDe(p, "f3")[0].reps = "10"; ejDe(p, "k1")[0].desc = "45 s"; });
  const e2 = aplicarPlan(e1, p2);
  assert.deepEqual(e2.desde, { f3: p2.rev, k1: p2.rev });
});

test("aplicarPlan desde: se conservan las entradas anteriores", () => {
  const e1 = aplicarPlan({ ...estadoVacio(), desde: { f2: 1 } }, structuredClone(planEjemplo));
  const p2 = siguiente(p => { ejDe(p, "f3")[0].reps = "10"; });
  assert.deepEqual(aplicarPlan(e1, p2).desde, { f2: 1, f3: p2.rev });
  assert.deepEqual(aplicarPlan(e1, siguiente(() => {})).desde, { f2: 1 });
});

test("aplicarPlan desde: series, esf, nota o des no cuentan como cambio de pauta", () => {
  const e1 = aplicarPlan(estadoVacio(), structuredClone(planEjemplo));
  const p2 = siguiente(p => { Object.assign(ejDe(p, "f3")[0], { series: 5, esf: 9, nota: "otra", des: 90 }); });
  assert.deepEqual(aplicarPlan(e1, p2).desde, {});
});

test("aplicarPlan desde: ejercicio en dos días cuenta si cambia en cualquiera de sus apariciones", () => {
  const e1 = aplicarPlan(estadoVacio(), structuredClone(planEjemplo));
  assert.equal(ejDe(planEjemplo, "m1").length, 2);
  for (const i of [0, 1]) {
    const p2 = siguiente(p => { ejDe(p, "m1")[i].reps = "12"; });
    assert.deepEqual(aplicarPlan(e1, p2).desde, { m1: p2.rev });
  }
});

test("aplicarPlan desde: ejercicio nuevo en el plan recibe desde[id] = rev nuevo", () => {
  const e1 = aplicarPlan(estadoVacio(), structuredClone(planEjemplo));
  const p2 = siguiente(p => {
    p.fichas.n1 = { n: "Nuevo", reg: "srp" };
    p.dias[0].bloques[0].ej.push({ id: "n1", series: 2, reps: "8" });
  });
  assert.deepEqual(aplicarPlan(e1, p2).desde, { n1: p2.rev });
});

test("aplicarPlan desde: no muta el estado de entrada", () => {
  const e1 = { ...aplicarPlan(estadoVacio(), structuredClone(planEjemplo)), desde: { f2: 1 } };
  const copia = structuredClone(e1);
  aplicarPlan(e1, siguiente(p => { ejDe(p, "f3")[0].reps = "10"; }));
  assert.deepEqual(e1, copia);
});

test("validarEstado desde: acepta ausente o enteros; rechaza no objeto o valores no enteros", () => {
  validarEstado(estadoVacio());
  validarEstado({ ...estadoVacio(), desde: {} });
  validarEstado({ ...estadoVacio(), desde: { f1: 2, f2: 3 } });
  for (const d of [null, [1], "x", 5, { f1: "2" }, { f1: 1.5 }, { f1: null }])
    assert.throws(() => validarEstado({ ...estadoVacio(), desde: d }), ErrorPlan);
});

const planConNotas = () => ({ ...structuredClone(planEjemplo), nom: "Nerea", ape: "Ejemplo", notas: { f1: "General f1", f2: "General f2" } });

const ejsDe = p => p.dias.flatMap(d => d.bloques.flatMap(b => b.ej));

// ---------- notas generales y específicas ----------

test("planParaEnviar: quita nom, ape y notas; la nota del ejercicio junta general y específica (general primero)", () => {
  const p = planConNotas();
  const ej = ejsDe(p);
  ej.find(e => e.id === "f1").nota = "Específica f1";
  delete ej.find(e => e.id === "f2").nota;
  const r = planParaEnviar(p);
  for (const k of ["nom", "ape", "notas"]) assert.equal(k in r, false);
  assert.equal(ejsDe(r).find(e => e.id === "f1").nota, "General f1\nEspecífica f1");
  assert.equal(ejsDe(r).find(e => e.id === "f2").nota, "General f2");
});

test("planParaEnviar: ejercicio sin ninguna nota → sin la clave; no muta el plan", () => {
  const p = planConNotas();
  delete ejsDe(p).find(x => x.id === "f3").nota;
  const copia = structuredClone(p);
  const r = planParaEnviar(p);
  assert.equal("nota" in ejsDe(r).find(x => x.id === "f3"), false);
  assert.deepEqual(p, copia);
});

test("planParaEnviar: plan sin nom, ape ni notas → deepEqual al de entrada", () => {
  assert.deepEqual(planParaEnviar(planEjemplo), planEjemplo);
});

test("planParaEnviar: ejercicio en dos días, general en los dos y específica en uno", () => {
  const p = { v: 1, id: "c", cli: "A", rev: 1, fecha: "2026-11-20", pautas: [], pesos: {}, fichas: { a: { n: "A", reg: "srp" } }, notas: { a: "G" },
    dias: [{ n: "D1", bloques: [{ ej: [{ id: "a", nota: "E" }] }] }, { n: "D2", bloques: [{ ej: [{ id: "a" }] }] }] };
  const r = planParaEnviar(p);
  assert.equal(r.dias[0].bloques[0].ej[0].nota, "G\nE");
  assert.equal(r.dias[1].bloques[0].ej[0].nota, "G");
});

test("aEnlace: codifica planParaEnviar (sin nom, ape ni notas; notas juntadas)", async () => {
  const p = planConNotas();
  assert.deepEqual(await deEnlace(await aEnlace(p)), planParaEnviar(p));
});

// ---------- mismoPlan ----------

// planConNotas más dos fichas de base: una con su nombre de la base y otra con uno propio.
const planParaComparar = () => {
  const p = planConNotas();
  p.fichas.b1 = { n: "Press de banca", reg: "srp" };
  p.fichas.b3 = { n: "Mi press", reg: "srp" };
  p.dias[0].bloques[2].ej.push({ id: "b1", series: 3, reps: "8" }, { id: "b3", series: 3, reps: "8" });
  return p;
};
const invertido = x => Array.isArray(x) ? x.map(invertido)
  : esObjeto(x) ? Object.fromEntries(Object.entries(x).reverse().map(([k, v]) => [k, invertido(v)])) : x;

test("mismoPlan: igual tras pasar por el enlace, con notas generales y fichas de base, completo o no", async () => {
  const p = planParaComparar();
  for (const opciones of [undefined, { completo: true }]) {
    const q = await deEnlace(await aEnlace(p, opciones));
    assert.equal(mismoPlan(p, q), true);
    assert.equal(mismoPlan(q, p), true);
    assert.equal(q.fichas.b3.n, "Mi press");
  }
});

test("mismoPlan: no cuentan la revisión, la fecha, la revisión de los pesos ni el orden de las claves", () => {
  const p = planParaComparar(), q = invertido(structuredClone(p));
  q.rev = 9;
  q.fecha = "2027-01-01";
  for (const x of Object.values(q.pesos)) x.rev = 9;
  assert.equal(mismoPlan(p, q), true);
});

test("mismoPlan: distinto si cambia lo que ve quien entrena", () => {
  const cambios = {
    kg: q => { q.pesos.f1.kg += 1; },
    "peso nuevo": q => { q.pesos.f2 = { kg: 5, rev: q.rev }; },
    serie: q => { q.dias[0].bloques[2].ej[0].series = 4; },
    "nota del ejercicio": q => { q.dias[0].bloques[2].ej[3].nota = "Otra"; },
    "nota general": q => { q.notas.f1 = "Otra"; },
    "nota del plan": q => { q.nota = "Otra"; },
    nombre: q => { q.cli = "Otra persona"; },
    id: q => { q.id = "otro0001abcd"; },
    "orden de ejercicios": q => { q.dias[0].bloques[2].ej.reverse(); },
    "orden de días": q => { q.dias.reverse(); },
    "vídeo de una ficha": q => { q.fichas.f1.vid = "https://example.com/v/otro"; },
    "nombre de una ficha de base": q => { q.fichas.b1.n = "Banca"; },
  };
  const p = planParaComparar();
  for (const [que, cambia] of Object.entries(cambios)) {
    const q = structuredClone(p);
    cambia(q);
    assert.equal(mismoPlan(p, q), false, que);
  }
});

test("mismoPlan: no muta ninguno de los dos", () => {
  const p = planParaComparar(), q = planParaComparar(), copia = structuredClone(p);
  mismoPlan(p, q);
  assert.deepEqual(p, copia);
  assert.deepEqual(q, copia);
});

test("exportarPlan: el archivo lleva planParaEnviar", () => {
  const p = planConNotas();
  assert.deepEqual(leerArchivo(exportarPlan(p)).plan, planParaEnviar(p, { completo: true }));
});

const planBase = () => ({ ...structuredClone(planEjemplo), fichas: {
  ...planEjemplo.fichas,
  b1: { n: base("b1").n, reg: base("b1").reg, vid: "https://v/1", nota: "ojo" },
  b2: { n: "Mi remo", reg: base("b2").reg },
  b3: {},
  b4: { n: base("b4").n, reg: base("b4").reg },
  e9: { n: "Propio", reg: "srp" },
} });

test("planParaEnviar: ficha de base sin n ni reg si el n es el de la base; n propio se conserva; {} → {}; ficha propia intacta", () => {
  const p = planBase();
  const f = planParaEnviar(p).fichas;
  assert.deepEqual(f.b1, { vid: "https://v/1", nota: "ojo" });
  assert.deepEqual(f.b2, { n: "Mi remo" });
  assert.deepEqual(f.b3, {});
  assert.deepEqual(f.b4, {});
  assert.deepEqual(f.e9, { n: "Propio", reg: "srp" });
});

test("planParaEnviar: con completo, las fichas de base salen con n y reg", () => {
  const p = planBase();
  assert.deepEqual(planParaEnviar(p, { completo: true }).fichas, p.fichas);
});

test("planParaEnviar: las fichas de base no mutan el plan de entrada", () => {
  const p = planBase(), copia = structuredClone(p);
  planParaEnviar(p);
  assert.deepEqual(p, copia);
});

test("aEnlace: ida y vuelta de fichas de base → vuelven con n y reg de la base (y el n propio)", async () => {
  const r = (await deEnlace(await aEnlace(planBase()))).fichas;
  assert.deepEqual(r.b1, { n: base("b1").n, reg: base("b1").reg, vid: "https://v/1", nota: "ojo" });
  assert.deepEqual(r.b2, { n: "Mi remo", reg: base("b2").reg });
  assert.deepEqual(r.b3, { n: base("b3").n, reg: base("b3").reg });
  assert.deepEqual(r.e9, { n: "Propio", reg: "srp" });
});

test("aEnlace: por defecto es más corto que con completo", async () => {
  const p = planBase();
  assert.ok((await aEnlace(p)).length < (await aEnlace(p, { completo: true })).length);
});

test("exportarPlan: las fichas de base llevan n y reg", () => {
  const p = planBase();
  const f = leerArchivo(exportarPlan(p)).plan.fichas;
  assert.deepEqual(f.b1, p.fichas.b1);
  assert.deepEqual(f.b4, p.fichas.b4);
});

const ids = bloques => bloques.map(b => b.ej.map(e => e.id).join(","));

const bloquesMover = () => [
  { t: "Movilidad", ej: [{ id: "m1", n: "Gato", reg: "srp" }, { id: "m2", n: "Puente", reg: "srp", nota: "x" }] },
  { t: "Fuerza", ej: [{ id: "f1", n: "Goblet", reg: "srp" }, { id: "f2", n: "Remo", reg: "srp" }, { id: "f3", n: "Press", reg: "srp" }] },
  { t: "Core", ej: [] },
  { t: "Cardio", ej: [{ id: "c1", n: "Bici", reg: "t" }] },
];

// ---------- mover ejercicio ----------

test("mover ejercicio: mismo bloque hacia abajo", () => {
  const bl = bloquesMover();
  assert.equal(moverEjercicio(bl, { b: 1, j: 0 }, { b: 1, j: 2 }), bl);
  assert.deepEqual(ids(bl), ["m1,m2", "f2,f3,f1", "", "c1"]);
});

test("mover ejercicio: mismo bloque hacia arriba", () => {
  const bl = bloquesMover();
  moverEjercicio(bl, { b: 1, j: 2 }, { b: 1, j: 0 });
  assert.deepEqual(ids(bl), ["m1,m2", "f3,f1,f2", "", "c1"]);
});

test("mover ejercicio: misma posición no cambia nada", () => {
  const bl = bloquesMover();
  moverEjercicio(bl, { b: 1, j: 1 }, { b: 1, j: 1 });
  assert.deepEqual(bl, bloquesMover());
});

test("mover ejercicio: a otro bloque, al principio", () => {
  const bl = bloquesMover();
  moverEjercicio(bl, { b: 0, j: 1 }, { b: 1, j: 0 });
  assert.deepEqual(ids(bl), ["m1", "m2,f1,f2,f3", "", "c1"]);
});

test("mover ejercicio: a otro bloque, en medio", () => {
  const bl = bloquesMover();
  moverEjercicio(bl, { b: 0, j: 0 }, { b: 1, j: 2 });
  assert.deepEqual(ids(bl), ["m2", "f1,f2,m1,f3", "", "c1"]);
});

test("mover ejercicio: a otro bloque, al final", () => {
  const bl = bloquesMover();
  moverEjercicio(bl, { b: 1, j: 0 }, { b: 3, j: 1 });
  assert.deepEqual(ids(bl), ["m1,m2", "f2,f3", "", "c1,f1"]);
});

test("mover ejercicio: a un bloque vacío", () => {
  const bl = bloquesMover();
  moverEjercicio(bl, { b: 1, j: 1 }, { b: 2, j: 0 });
  assert.deepEqual(ids(bl), ["m1,m2", "f1,f3", "f2", "c1"]);
});

test("mover ejercicio: a un bloque anterior", () => {
  const bl = bloquesMover();
  moverEjercicio(bl, { b: 3, j: 0 }, { b: 0, j: 1 });
  assert.deepEqual(ids(bl), ["m1,c1,m2", "f1,f2,f3", "", ""]);
});

test("mover ejercicio: es el mismo objeto, con todos sus campos, y el total no cambia", () => {
  const bl = bloquesMover();
  const obj = bl[0].ej[1];
  const total = bl.reduce((n, b) => n + b.ej.length, 0);
  moverEjercicio(bl, { b: 0, j: 1 }, { b: 2, j: 0 });
  assert.equal(bl[2].ej[0], obj);
  assert.deepEqual(bl[2].ej[0], { id: "m2", n: "Puente", reg: "srp", nota: "x" });
  assert.equal(bl.reduce((n, b) => n + b.ej.length, 0), total);
});

test("paso ejercicio: dentro del bloque", () => {
  const bl = bloquesMover();
  assert.deepEqual(pasoEjercicio(bl, 1, 1, -1), { b: 1, j: 0 });
  assert.deepEqual(pasoEjercicio(bl, 1, 1, 1), { b: 1, j: 2 });
});

test("paso ejercicio: el primero sube al final del bloque anterior", () => {
  const bl = bloquesMover();
  assert.deepEqual(pasoEjercicio(bl, 1, 0, -1), { b: 0, j: 2 });
});

test("paso ejercicio: sube a un bloque anterior vacío → j 0", () => {
  const bl = bloquesMover();
  assert.deepEqual(pasoEjercicio(bl, 3, 0, -1), { b: 2, j: 0 });
});

test("paso ejercicio: el último baja al principio del bloque siguiente", () => {
  const bl = bloquesMover();
  assert.deepEqual(pasoEjercicio(bl, 0, 1, 1), { b: 1, j: 0 });
  assert.deepEqual(pasoEjercicio(bl, 1, 2, 1), { b: 2, j: 0 });
});

test("paso ejercicio: no se mueve más allá de los extremos → null", () => {
  const bl = bloquesMover();
  assert.equal(pasoEjercicio(bl, 0, 0, -1), null);
  assert.equal(pasoEjercicio(bl, 3, 0, 1), null);
});

test("paso ejercicio + mover: cruza bloques en ambos sentidos", () => {
  const bl = bloquesMover();
  moverEjercicio(bl, { b: 1, j: 0 }, pasoEjercicio(bl, 1, 0, -1));
  assert.deepEqual(ids(bl), ["m1,m2,f1", "f2,f3", "", "c1"]);
  moverEjercicio(bl, { b: 1, j: 1 }, pasoEjercicio(bl, 1, 1, 1));
  assert.deepEqual(ids(bl), ["m1,m2,f1", "f2", "f3", "c1"]);
  moverEjercicio(bl, { b: 0, j: 2 }, pasoEjercicio(bl, 0, 2, 1));
  assert.deepEqual(ids(bl), ["m1,m2", "f1,f2", "f3", "c1"]);
});

const base = id => BIBLIOTECA.find(b => b.id === id);

// ---------- ejercicios de base en el editor ----------

test("completarBase: las fichas de base sin n o sin reg los toman de BIBLIOTECA; el resto igual; no muta", () => {
  const plan = { v: 1, fichas: { b1: {}, b2: { n: "Mío", vid: "https://v/1" }, b3: { reg: "t" }, e1: { n: "A", reg: "srp" }, e2: { n: "B" } } };
  const copia = structuredClone(plan);
  const r = completarBase(plan);
  assert.deepEqual(r.fichas.b1, { n: base("b1").n, reg: base("b1").reg });
  assert.deepEqual(r.fichas.b2, { n: "Mío", vid: "https://v/1", reg: base("b2").reg });
  assert.deepEqual(r.fichas.b3, { n: base("b3").n, reg: "t" });
  assert.deepEqual(r.fichas.e1, { n: "A", reg: "srp" });
  assert.deepEqual(r.fichas.e2, { n: "B" });
  assert.deepEqual(plan, copia);
});

// ---------- versiones y migración ----------

test("migrar: aplica los pasos de v a v+1 hasta la actual y no muta", () => {
  const pasos = { 1: o => ({ ...o, v: 2, nuevo: "x" }), 2: o => ({ ...o, v: 3, otro: o.nuevo + "y" }) };
  const ini = { v: 1, a: 1 };
  assert.deepEqual(migrar(ini, 3, pasos), { v: 3, a: 1, nuevo: "x", otro: "xy" });
  assert.deepEqual(migrar({ v: 2 }, 2, pasos), { v: 2 });
  assert.deepEqual(ini, { v: 1, a: 1 });
  assert.throws(() => migrar({ v: 4 }, 3, pasos), ErrorVersion);
  assert.deepEqual(migrar(null, 3, pasos), null);   // lo que no es un objeto lo rechaza la validación
});

// ---------- V_PLAN, migrarPlan, esObjeto, slug, idYouTube, conTexto ----------

test("V_PLAN: 1 (aún no hay versiones antiguas del plan: migrarPlan no tiene pasos)", () => {
  assert.equal(V_PLAN, 1);
});

test("migrarPlan: un plan v1 se devuelve igual (mismo contenido, sin mutar)", () => {
  const p = structuredClone(planEjemplo), copia = structuredClone(p);
  assert.deepEqual(migrarPlan(p), copia);
  assert.deepEqual(p, copia);
});

test("migrarPlan: más nuevo que V_PLAN → ErrorVersion (que es un ErrorPlan)", () => {
  assert.throws(() => migrarPlan({ ...planEjemplo, v: V_PLAN + 1 }), e => e instanceof ErrorVersion && e instanceof ErrorPlan);
});

test("migrarPlan: sin versión entera, v de más abajo sin paso (0) o no objeto → se deja como está", () => {
  for (const x of [null, undefined, 5, "plan", [1], {}, { v: "1" }, { v: 0, a: 1 }]) assert.deepEqual(migrarPlan(x), x);
});

test("esObjeto: objetos planos sí; null, arrays y primitivos no", () => {
  assert.equal(esObjeto({}), true);
  assert.equal(esObjeto({ a: 1 }), true);
  for (const x of [null, undefined, [], [1], "a", 0, true, () => 1]) assert.equal(esObjeto(x), false, String(x));
});

test("slug: minúsculas sin acentos y guiones; sin guiones en los extremos", () => {
  assert.equal(slug("Press de banca"), "press-de-banca");
  assert.equal(slug("  Sentadilla Búlgara!! "), "sentadilla-bulgara");
  assert.equal(slug("a_b/c  d"), "a-b-c-d");
  assert.equal(slug("Ñandú 2x"), "nandu-2x");
});

test("slug: sin letras ni números → «»", () => {
  assert.equal(slug(""), "");
  assert.equal(slug("  ¡¿?! "), "");
});

test("idYouTube: youtu.be, watch?v=, shorts y embed → los 11 caracteres", () => {
  const id = "abcDEF_-123";
  for (const u of [`https://youtu.be/${id}`, `https://www.youtube.com/watch?v=${id}`, `https://www.youtube.com/watch?x=1&v=${id}&t=5`,
    `https://youtube.com/shorts/${id}`, `https://www.youtube.com/embed/${id}`]) assert.equal(idYouTube(u), id, u);
});

test("idYouTube: no es de YouTube, id corto, vacío, null o undefined → undefined", () => {
  for (const u of ["https://ejemplo.com/video", "https://youtu.be/corto", "", null, undefined]) assert.equal(idYouTube(u), undefined, String(u));
});

test("idYouTube: comportamiento actual: no mira el dominio (cualquier URL con ?v=11 caracteres vale) y con un id de más de 11 coge los 11 primeros", () => {
  assert.equal(idYouTube("https://otro.com/x?v=abcdefghijk"), "abcdefghijk");
  assert.equal(idYouTube("https://youtu.be/abcdefghijklmn"), "abcdefghijk");
});

test("conTexto: verdadero si el título o el cuerpo tienen algo más que espacios", () => {
  assert.ok(conTexto({ t: "Ritmo", x: "" }));
  assert.ok(conTexto({ t: "  ", x: "Baja lento" }));
  assert.equal(conTexto({ t: " ", x: "\n\t" }), "");
  assert.equal(conTexto({ t: "", x: "" }), "");
});

test("conTexto: comportamiento actual: devuelve el texto recortado (no un booleano); sin t lanza (sin x solo si t está vacío)", () => {
  assert.equal(conTexto({ t: " a ", x: "b" }), "a");
  assert.throws(() => conTexto({ x: "a" }), TypeError);
  assert.throws(() => conTexto(null), TypeError);
});

test("migrarPlan: comportamiento actual: v no entera pero mayor que V_PLAN (1.5) también es ErrorVersion", () => {
  assert.throws(() => migrarPlan({ v: 1.5 }), ErrorVersion);
});

// ---------- textoSesion ----------


test("textoSesion: peso, reps y series con las de la pauta o tot", () => {
  const r = { fecha: "2026-12-10", id: "f1", peso: 12, reps: 10, series: 2 };
  assert.equal(textoSesion(r, 3, () => ""), "12\u00a0kg · 10 reps · 2/3 series");
  assert.equal(textoSesion({ ...r, tot: 4 }, 3, () => ""), "12\u00a0kg · 10 reps · 2/4 series");
  assert.equal(textoSesion({ ...r, series: 3 }, undefined, () => ""), "12\u00a0kg · 10 reps · 3/1 series");
});

test("textoSesion: peso con coma decimal y espacio duro antes de kg", () => {
  const t = textoSesion({ id: "f1", peso: 12.5, hecho: true }, 3, () => "");
  assert.ok(t.startsWith("12,5\u00a0kg"));
  assert.ok(!t.includes("12.5"));
});

test("textoSesion: tiempo en segundos, minutos exactos y min:seg", () => {
  assert.equal(textoSesion({ id: "k1", seg: 45, series: 1 }, 1, () => ""), "45 s · 1/1 series");
  assert.equal(textoSesion({ id: "k1", seg: 120, hecho: true }, 1, () => ""), "2 min · hecho");
  assert.equal(textoSesion({ id: "k1", seg: 90, hecho: true }, 1, () => ""), "1:30 min · hecho");
});

test("textoSesion: hecho, esfuerzo, dolor y por con la función nombre", () => {
  assert.equal(textoSesion({ id: "f1", hecho: true }, 3, () => ""), "hecho");
  assert.equal(textoSesion({ id: "f1", hecho: true, esf: 7 }, 3, () => ""), "hecho · esfuerzo 7");
  assert.equal(textoSesion({ id: "f1", dolor: true }, 3, () => ""), "paró por dolor");
  const pedidos = [];
  const t = textoSesion({ id: "f1", por: "a1", hecho: true }, 3, id => { pedidos.push(id); return "Sentadilla a caja"; });
  assert.equal(t, "con Sentadilla a caja · hecho");
  assert.deepEqual(pedidos, ["a1"]);
});

// ---------- Lo que la app rellena (estado.js) ----------

const F = "2026-12-10", AYER = "2026-12-09", ANTES = "2026-12-01";
const ejE = (id, extra = {}) => ({ id, ...extra });
const planE = (dias, fichas = {}) => ({ id: "c1", rev: 1, fichas, dias: dias.map(ej => ({ bloques: [{ ej }] })) });
const estE = (extra = {}, plan = planE([[ejE("f1")]], { f1: { n: "F1", reg: "pr" }, a1: { n: "A1", reg: "pr" } })) =>
  ({ ...estadoVacio(), plan, ...extra, registros: (extra.registros ?? []).map(r => ({ rev: 1, ...r })) });   // los registros reales llevan rev

test("recientes: ordena por fecha, la más reciente primero", () => {
  const rs = [{ fecha: ANTES }, { fecha: F }, { fecha: AYER }].sort(recientes);
  assert.deepEqual(rs.map(r => r.fecha), [F, AYER, ANTES]);
});

test("registroDe: el de esa fecha y ese id; sin él, undefined", () => {
  const r = { fecha: F, id: "f1" };
  const e = estE({ registros: [{ fecha: AYER, id: "f1" }, { fecha: F, id: "f2" }, r] });
  assert.deepEqual(registroDe(e, F, "f1"), { ...r, rev: 1 });
  assert.equal(registroDe(e, F, "f9"), undefined);
});

test("fichaDe: la del plan o la de un propio; si no hay, undefined", () => {
  const e = estE({ propios: { "c-x": { n: "X", reg: "pr", o: "f1" } } });
  assert.equal(fichaDe(e, "f1").n, "F1");
  assert.equal(fichaDe(e, "c-x").n, "X");
  assert.equal(fichaDe(e, "zz"), undefined);
});

test("actualDe: cambio del día > cambio fijo > el del plan; sin ficha, vuelve al del plan", () => {
  const e = estE({ cambios: { f1: "a1" }, registros: [{ fecha: F, id: "f1", por: "a2" }] });
  e.plan.fichas.a2 = { n: "A2", reg: "pr" };
  assert.equal(actualDe(e, F, "f1"), "a2");
  assert.equal(actualDe(e, AYER, "f1"), "a1");
  assert.equal(actualDe(estE(), F, "f1"), "f1");
  const sinFicha = estE({ cambios: { f1: "zz" }, registros: [{ fecha: F, id: "f1", por: "yy" }] });
  assert.equal(actualDe(sinFicha, F, "f1"), "f1");
  assert.equal(actualDe(sinFicha, AYER, "f1"), "f1");
});

test("seriesDe: las del día (tot), las del último día entrenado con la misma ps, las de la pauta o 1", () => {
  const e = ejE("f1", { series: 3 });
  assert.equal(seriesDe(estE({ registros: [{ fecha: F, id: "f1", tot: 5 }] }), F, e), 5);
  const hist = [{ fecha: ANTES, id: "f1", tot: 4, ps: 3, series: 4 }, { fecha: AYER, id: "f1", tot: 2, ps: 3, series: 2 }];
  assert.equal(seriesDe(estE({ registros: hist }), F, e), 2);   // el último
  assert.equal(seriesDe(estE({ registros: hist }), F, ejE("f1", { series: 4 })), 4);   // ps distinta: la pauta
  assert.equal(seriesDe(estE({ registros: [{ fecha: AYER, id: "f1", tot: 2, ps: 3 }] }), F, e), 3);   // sin entrenar: no cuenta
  assert.equal(seriesDe(estE(), F, e), 3);
  assert.equal(seriesDe(estE(), F, ejE("f1")), 1);
});

test("seriesDe: el historial es del ejercicio que se hace (por)", () => {
  const e = ejE("f1", { series: 3 });
  const est = estE({ cambios: { f1: "a1" }, registros: [{ fecha: AYER, id: "f1", por: "a1", tot: 5, ps: 3, series: 5 }, { fecha: AYER, id: "x", tot: 2, ps: 3, series: 2 }] });
  assert.equal(seriesDe(est, F, e), 5);
});

test("conPautaActual: sin desde, todo; con desde, solo desde esa revisión", () => {
  assert.equal(conPautaActual(estE(), { id: "f1", rev: 0 }), true);
  const est = estE({ desde: { f1: 3 } });
  assert.equal(conPautaActual(est, { id: "f1", rev: 2 }), false);
  assert.equal(conPautaActual(est, { id: "f1", rev: 3 }), true);
  assert.equal(conPautaActual(est, { id: "f2", rev: 0 }), true);
});

test("repsDe: sin rango, las últimas de un día entrenado o las de la pauta", () => {
  const e = ejE("f1", { reps: "10" });
  assert.equal(repsDe(estE(), e, "f1"), 10);
  assert.equal(repsDe(estE(), ejE("f1"), "f1"), undefined);
  assert.equal(repsDe(estE({ registros: [{ fecha: AYER, id: "f1", reps: 12, series: 1 }] }), e, "f1"), 12);
  assert.equal(repsDe(estE({ registros: [{ fecha: AYER, id: "f1", reps: 12 }] }), e, "f1"), 10);   // sin entrenar
  const dos = [{ fecha: ANTES, id: "f1", reps: 8, series: 1 }, { fecha: AYER, id: "f1", reps: 9, series: 1 }];
  assert.equal(repsDe(estE({ registros: dos }), e, "f1"), 9);
});

test("repsDe: con rango, dentro del rango (lo menos sin historial; «8–12» y «8 a 12» también)", () => {
  for (const reps of ["8-12", "8–12", "8 a 12"]) {
    const e = ejE("f1", { reps });
    assert.equal(repsDe(estE(), e, "f1"), 8);
    assert.equal(repsDe(estE({ registros: [{ fecha: AYER, id: "f1", reps: 10, series: 1 }] }), e, "f1"), 10);
    assert.equal(repsDe(estE({ registros: [{ fecha: AYER, id: "f1", reps: 20, series: 1 }] }), e, "f1"), 12);
    assert.equal(repsDe(estE({ registros: [{ fecha: AYER, id: "f1", reps: 3, series: 1 }] }), e, "f1"), 8);
  }
  assert.equal(repsDe(estE(), ejE("f1", { reps: "12-8" }), "f1"), 8);   // rango al revés
});

test("repsDe: desde descarta el historial anterior a la revisión de la pauta; por filtra el ejercicio", () => {
  const e = ejE("f1", { reps: "8-12" });
  const reg = [{ fecha: AYER, id: "f1", rev: 1, reps: 11, series: 1 }];
  assert.equal(repsDe(estE({ registros: reg, desde: { f1: 2 } }), e, "f1"), 8);
  assert.equal(repsDe(estE({ registros: [{ ...reg[0], rev: 2 }], desde: { f1: 2 } }), e, "f1"), 11);
  const conPor = [{ fecha: AYER, id: "f1", por: "a1", rev: 1, reps: 11, series: 1 }];
  assert.equal(repsDe(estE({ registros: conPor }), e, "f1"), 8);
  assert.equal(repsDe(estE({ registros: conPor }), e, "a1"), 11);
});

test("segDe: tiempo del mismo día aunque no cuente; de otros días solo si cuenta; si no, lo menos de la pauta", () => {
  const e = ejE("k1", { desc: "20-30 s" });
  const est = r => estE({ registros: r }, planE([[e]], { k1: { n: "K", reg: "t" } }));
  assert.equal(segDe(est([]), F, e), 20);
  assert.equal(segDe(est([{ fecha: F, id: "k1", seg: 25 }]), F, e), 25);
  assert.equal(segDe(est([{ fecha: AYER, id: "k1", seg: 25 }]), F, e), 20);
  assert.equal(segDe(est([{ fecha: AYER, id: "k1", seg: 25, hecho: true }]), F, e), 25);
  assert.equal(segDe(est([{ fecha: AYER, id: "k1", seg: 25, series: 1 }, { fecha: ANTES, id: "k1", seg: 40, hecho: true }]), F, e), 25);
  assert.equal(segDe(est([{ fecha: F, id: "k1", seg: 28 }, { fecha: AYER, id: "k1", seg: 50, hecho: true }]), F, e), 28);
  assert.equal(segDe(est([]), F, ejE("k1")), 0);
  const viejo = estE({ registros: [{ fecha: AYER, id: "k1", rev: 1, seg: 25, hecho: true }], desde: { k1: 2 }, plan: planE([[e]], { k1: { n: "K", reg: "t" } }) });
  assert.equal(segDe(viejo, F, e), 20);
});

test("rellenoDe: sin alternativa, con la suya (por, su peso) y seg solo con reg «t»", () => {
  const fichas = { f1: { n: "F1", reg: "pr" }, a1: { n: "A1", reg: "pr" }, k1: { n: "K", reg: "t" }, k2: { n: "K2", reg: "t" } };
  const e = ejE("f1", { reps: "10" }), k = ejE("k1", { desc: "30 s" });
  const est = estE({ pesos: { f1: 20, a1: 5, k1: 7 }, cambios: { k1: "k2" } }, planE([[e, k]], fichas));
  assert.deepEqual(rellenoDe(est, F, e), { por: undefined, peso: 20, reps: 10, seg: undefined });
  assert.deepEqual(rellenoDe(est, F, e, "a1"), { por: "a1", peso: 5, reps: 10, seg: undefined });
  assert.deepEqual(rellenoDe(est, F, k, "k1"), { por: undefined, peso: 7, reps: undefined, seg: 30 });
  assert.equal(rellenoDe(est, F, k).por, "k2");   // por defecto, el actual
  assert.equal(rellenoDe(est, F, k).seg, 30);
  assert.equal(rellenoDe(est, F, ejE("k1")).seg, undefined);   // sin tiempo → undefined, no 0
});

test("estaHecho: dolor, chk, t sin series y por series", () => {
  const fichas = { f1: { n: "F1", reg: "pr" }, c1: { n: "C", reg: "chk" }, k1: { n: "K", reg: "t" } };
  const f1 = ejE("f1", { series: 3 }), c1 = ejE("c1"), k1 = ejE("k1"), k2 = ejE("k1", { series: 2 });
  const est = r => estE({ registros: r }, planE([[f1, c1, k1]], fichas));
  assert.equal(estaHecho(est([{ fecha: F, id: "f1", dolor: true }]), F, f1), true);
  assert.equal(estaHecho(est([{ fecha: F, id: "c1", dolor: true }]), F, c1), true);
  assert.equal(estaHecho(est([]), F, c1), false);
  assert.equal(estaHecho(est([{ fecha: F, id: "c1", hecho: true }]), F, c1), true);
  assert.equal(estaHecho(est([]), F, k1), false);
  assert.equal(estaHecho(est([{ fecha: F, id: "k1", hecho: true }]), F, k1), true);
  assert.equal(estaHecho(est([{ fecha: F, id: "k1", series: 1 }]), F, k2), false);
  assert.equal(estaHecho(est([{ fecha: F, id: "k1", series: 2 }]), F, k2), true);
  assert.equal(estaHecho(est([]), F, f1), false);
  assert.equal(estaHecho(est([{ fecha: F, id: "f1", series: 2 }]), F, f1), false);
  assert.equal(estaHecho(est([{ fecha: F, id: "f1", series: 3 }]), F, f1), true);
  assert.equal(estaHecho(est([{ fecha: F, id: "f1", series: 2, tot: 2 }]), F, f1), true);   // series del día
  assert.equal(estaHecho(est([{ fecha: AYER, id: "f1", series: 3 }]), F, f1), false);   // otro día
});

test("diaQueToca: sin registros, 0; última sesión hoy, ese día; otro día, el siguiente (con vuelta)", () => {
  const plan = planE([[ejE("a"), ejE("b")], [ejE("c")], [ejE("d")]]);
  const est = r => estE({ registros: r }, plan);
  assert.equal(diaQueToca(est([]), F), 0);
  assert.equal(diaQueToca(est([{ fecha: AYER, id: "a" }]), F), 0);   // sin entrenar: no cuenta
  assert.equal(diaQueToca(est([{ fecha: F, id: "c", hecho: true }]), F), 1);
  assert.equal(diaQueToca(est([{ fecha: AYER, id: "a", hecho: true }, { fecha: AYER, id: "b", series: 1 }]), F), 1);
  assert.equal(diaQueToca(est([{ fecha: AYER, id: "c", hecho: true }]), F), 2);
  assert.equal(diaQueToca(est([{ fecha: AYER, id: "d", dolor: true }]), F), 0);   // vuelta
  assert.equal(diaQueToca(est([{ fecha: ANTES, id: "a", hecho: true }, { fecha: AYER, id: "c", hecho: true }]), F), 2);   // la última
  assert.equal(diaQueToca(est([{ fecha: AYER, id: "a", hecho: true }, { fecha: AYER, id: "b", hecho: true }, { fecha: AYER, id: "c", hecho: true }]), F), 1);   // el día con más coincidencias
});

// ---------- ids de los datos de fuera ----------

const planCon = (poner, id) => { const p = structuredClone(planEjemplo); poner(p, id); return p; };
// El enlace y el .plan a mano: aEnlace y exportarPlan quitan `notas` (planParaEnviar).
const enlaceCrudo = async p => "p1." + aBase64url(new Uint8Array(await new Response(
  new Response(conInf(JSON.stringify(p))).body.pipeThrough(new CompressionStream("deflate"))).arrayBuffer()));
const archivoPlan = p => conInf(JSON.stringify({ app: APP, tipo: "plan", plan: p }));
const archivoCopia = e => conInf(exportarCopia(e, "2026-12-22"));
const conMensaje = msg => e => e instanceof ErrorPlan && !(e instanceof ErrorVersion) && e.message === msg;

const registro = (extra = {}) => ({ fecha: "2026-12-10", id: "f1", ...extra });
const estadoCon = extra => ({ ...estadoVacio(), plan: structuredClone(planEjemplo), ...extra });
const SITIOS_ESTADO = [
  ...SITIOS_PLAN.map(([sitio, poner]) => [`plan: ${sitio}`, id => estadoCon({ plan: planCon(poner, id) })]),
  ["clave de pesos", id => estadoCon({ pesos: { [id]: 5 } })],
  ["clave de cambios", id => estadoCon({ cambios: { [id]: "a1" } })],
  ["valor de cambios", id => estadoCon({ cambios: { f1: id } })],
  ["clave de nombres", id => estadoCon({ nombres: { [id]: "Prensa" } })],
  ["clave de propios", id => estadoCon({ propios: { [id]: { n: "X", reg: "srp", o: "f1" } } })],
  ["o de un propio", id => estadoCon({ propios: { "c-x": { n: "X", reg: "srp", o: id } } })],
  ["clave de desde", id => estadoCon({ desde: { [id]: 2 } })],
  ["id de un registro", id => estadoCon({ registros: [registro({ id })] })],
  ["por de un registro", id => estadoCon({ registros: [registro({ por: id })] })],
  ["registro sin plan", id => estadoCon({ plan: null, registros: [registro({ id })] })],
];

for (const [sitio, poner] of SITIOS_PLAN) {
  test(`ids: enlace con un id raro (${sitio}) → «Enlace incompleto»`, async () => {
    const p = planCon(poner, ID_MALO);
    validarPlan(p);
    await assert.rejects(deEnlace(await enlaceCrudo(p)), conMensaje("Enlace incompleto"));
  });
  test(`ids: archivo de plan con un id raro (${sitio}) → «Plan con formato desconocido»`, () => {
    const p = planCon(poner, ID_MALO);
    validarPlan(p);
    assert.throws(() => leerArchivo(archivoPlan(p)), conMensaje("Plan con formato desconocido"));
  });
}

for (const [sitio, poner] of SITIOS_ESTADO) {
  test(`ids: copia con un id raro (${sitio}) → «Copia dañada»`, () => {
    const e = poner(ID_MALO);
    validarEstado(e);
    assert.throws(() => leerArchivo(exportarCopia(e, "2026-12-22")), conMensaje("Copia dañada"));
  });
}

test("ids: vacío, del prototipo, con espacio, tilde o salto de línea → ErrorPlan", async () => {
  for (const id of OTROS_MALOS) {
    const p = planCon(conFicha, id), caso = JSON.stringify(id);
    validarPlan(p);
    await assert.rejects(deEnlace(await enlaceCrudo(p)), conMensaje("Enlace incompleto"), caso);
    assert.throws(() => leerArchivo(archivoPlan(p)), conMensaje("Plan con formato desconocido"), caso);
    assert.throws(() => leerArchivo(exportarCopia(estadoCon({ plan: p }), "2026-12-22")), conMensaje("Copia dañada"), caso);
  }
});

test("ids: validarPlan y validarEstado siguen aceptando ids raros (lo ya guardado)", () => {
  for (const id of [ID_MALO, ...OTROS_MALOS]) {
    validarPlan(planCon(conFicha, id));
    validarEstado(estadoCon({ plan: planCon(conFicha, id), registros: [registro({ id, por: id })], cambios: { [id]: id } }));
  }
});

test("ids: un id largo válido y los datos sin ids raros se leen igual", async () => {
  for (const p of [planEjemplo, ...SITIOS_PLAN.map(([, poner]) => planCon(poner, ID_LARGO))]) {
    assert.deepEqual(await deEnlace(await enlaceCrudo(p)), p);
    assert.deepEqual(leerArchivo(archivoPlan(p)).plan, p);
  }
  for (const e of [estadoVacio(), ...SITIOS_ESTADO.map(([, poner]) => poner(ID_LARGO))]) {
    assert.deepEqual(leerArchivo(exportarCopia(e, "2026-12-22")).estado, e);
  }
});

test("ids: campos opcionales ausentes o que no son objetos se toleran", async () => {
  const p = { ...structuredClone(planEjemplo), notas: 5 };
  assert.deepEqual(await deEnlace(await enlaceCrudo(p)), p);
  assert.deepEqual(leerArchivo(archivoPlan(p)).plan, p);
  for (const nombres of [undefined, null, 5]) {
    const leido = leerArchivo(exportarCopia(estadoCon({ nombres }), "2026-12-22")).estado;
    assert.equal(leido.nombres, nombres);
  }
});

// ---------- tipos y topes de los datos de fuera ----------

const planTipos = poner => { const p = structuredClone(planEjemplo); poner(p); return p; };

for (const [caso, poner] of [...PLAN_MALOS, ...PLAN_NUMERO_LARGO]) {
  test(`tipos: enlace, archivo de plan y copia con ${caso} → ErrorPlan`, async () => {
    const p = planTipos(poner);
    await rechaza(deEnlace(await enlaceCrudo(p)));
    assert.throws(() => leerArchivo(archivoPlan(p)), ErrorPlan, "archivo de plan");
    assert.throws(() => leerArchivo(archivoCopia(estadoCon({ plan: p }))), ErrorPlan, "copia");
  });
}

for (const [caso, poner] of PLAN_BUENOS) {
  test(`tipos: enlace, archivo de plan y copia con ${caso} se leen`, async () => {
    const p = planTipos(poner);
    await deEnlace(await enlaceCrudo(p));
    leerArchivo(archivoPlan(p));
    leerArchivo(archivoCopia(estadoCon({ plan: p })));
  });
}

test("tipos: conNumeroLargo, algún reps o desc de algún día con 10 o más cifras seguidas", () => {
  for (const [caso, poner] of PLAN_NUMERO_LARGO) assert.equal(formato.conNumeroLargo(planTipos(poner)), true, caso);
  for (const k of ["reps", "desc"]) {
    const p = planTipos(p => { p.dias.at(-1).bloques.at(-1).ej.at(-1)[k] = "1234567890"; });
    assert.equal(formato.conNumeroLargo(p), true, `último ejercicio del último día, ${k}`);
  }
  for (const [caso, poner] of PLAN_BUENOS) assert.equal(formato.conNumeroLargo(planTipos(poner)), false, caso);
  assert.equal(formato.conNumeroLargo(planEjemplo), false);
});

const conRegistro = poner => {
  const e = estadoCon({ registros: [registro({ hecho: true })] });
  poner(e);
  return e;
};

for (const [caso, poner] of ESTADO_MALOS) {
  test(`tipos: copia con ${caso} → «Copia dañada»`, () => {
    assert.throws(() => leerArchivo(archivoCopia(conRegistro(poner))), conMensaje("Copia dañada"));
  });
}

for (const [caso, poner] of ESTADO_BUENOS) {
  test(`tipos: copia con ${caso} se lee igual`, () => {
    const e = conRegistro(poner);
    assert.deepEqual(leerArchivo(archivoCopia(e)).estado, e);
  });
}

test("tipos: validarEstado sigue aceptando registros, pesos y nombres raros (lo ya guardado)", () => {
  for (const [caso, poner] of ESTADO_MALOS.filter(([c]) => !c.includes("infinito"))) {
    assert.doesNotThrow(() => validarEstado(conRegistro(poner)), caso);
  }
});

// ---------- series sin número en la pauta ----------

test("seriesDe: con series null en el plan, el tot del último día entrenado sin ps", () => {
  const registros = [{ fecha: AYER, id: "f1", tot: 4, series: 4 }];
  assert.equal(seriesDe(estE({ registros }), F, ejE("f1", { series: null })), 4);
});

test("cambiaSeries: ps son las series de la pauta", () => {
  const r = estado.cambiaSeries(ejE("f1", { series: 3 }), 4);
  assert.equal(r.tot, 4);
  assert.equal(r.ps, 3);
});

test("cambiaSeries: sin series en la pauta (null o ausente) o sin tot, ps undefined", () => {
  for (const [e, tot] of [[ejE("f1", { series: null }), 4], [ejE("f1"), 4], [ejE("f1", { series: 3 }), null], [ejE("f1", { series: 3 }), undefined]]) {
    const r = estado.cambiaSeries(e, tot);
    assert.equal(r.tot, tot);
    assert.equal(r.ps, undefined, JSON.stringify([e, tot]));
  }
});

test("cambiaSeries: registrado con series null, el estado guardado sigue valiendo", () => {
  const e = registrar(estadoCon(), F, { id: "f1", ...estado.cambiaSeries(ejE("f1", { series: null }), 4) });
  validarEstado(JSON.parse(JSON.stringify(e)));
});

test("tipos: enlace y archivo de plan con una ficha de base sin n ni reg se leen (la completa completarBase)", async () => {
  const p = planTipos(x => { x.fichas.b1 = {}; });
  await deEnlace(await enlaceCrudo(p));
  leerArchivo(archivoPlan(p));
});

test("tipos: validarPlan y validarEstado siguen aceptando tipos raros (lo ya guardado)", () => {
  const p = planTipos(x => {
    delete x.dias[0].bloques[0].n;
    Object.assign(x.dias[0].bloques[0].ej[0], { series: 1e12, reps: 10, desc: {}, nota: [], esf: "7" });
    x.nota = 5;
    Object.assign(x.fichas.f1, { nota: 5, vid: 5, reg: "x" });
  });
  validarPlan(p);
  validarEstado(estadoCon({ plan: p }));
});
