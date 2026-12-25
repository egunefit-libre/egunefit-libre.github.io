import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { estado, plan, movil, biblioteca, montar, DESCANSO } from "./editor-minimo.js";

const { marcaCambio, quitadosDelEnviado, diaNuevo, columnasDe, entradaDe } = plan;
const { resumen, descanso } = movil;

const fichas = () => ({
  s: { n: "Sentadilla", reg: "srp", def: { series: 4, reps: "8", des: 120 } },
  s2: { n: "Prensa", reg: "srp" },
  t: { n: "Plancha", reg: "t", def: { series: 2, desc: "30 s" } },
  c: { n: "Estirar", reg: "chk" },
  c2: { n: "Foam", reg: "chk", def: { series: 1, reps: "5", des: 30 } },
});
const dias = (...ej) => ej.map(l => ({ n: "D", bloques: [{ n: "B", ej: l }] }));
const plano = (ds, extra = {}) => ({ id: "c1", dias: ds, pesos: {}, ...extra });
const NUEVO = '<span class="est nue">nuevo</span>', CAMBIA = '<span class="est cam">cambia</span>';

test("marcaCambio: sin enviado → vacío", () => {
  const b = plano(dias([{ id: "s" }]));
  montar({ fichas: fichas(), borrador: b });
  assert.equal(marcaCambio(b, { id: "s" }, 0), "");
});

test("marcaCambio: ejercicio que no estaba → nuevo", () => {
  const b = plano(dias([{ id: "s" }, { id: "s2" }]));
  montar({ fichas: fichas(), borrador: b, enviados: { c1: plano(dias([{ id: "s" }])) } });
  assert.equal(String(marcaCambio(b, { id: "s2" }, 0)), NUEVO);
});

test("marcaCambio: igual → vacío", () => {
  const e = { id: "s", series: 3, reps: "10" };
  const b = plano(dias([e]));
  montar({ fichas: fichas(), borrador: b, enviados: { c1: plano(dias([{ ...e }])) } });
  assert.equal(marcaCambio(b, e, 0), "");
});

test("marcaCambio: cambia una pauta (series, reps, desc, des, esf, nota) → cambia", () => {
  for (const [k, val] of [["series", 5], ["reps", "12"], ["desc", "20 s"], ["des", 90], ["esf", 8], ["nota", "x"]]) {
    const e = { id: "s", series: 3, reps: "10", desc: "10 s", des: 60, esf: 7, nota: "a" };
    const b = plano(dias([{ ...e, [k]: val }]));
    montar({ fichas: fichas(), borrador: b, enviados: { c1: plano(dias([e])) } });
    assert.equal(String(marcaCambio(b, b.dias[0].bloques[0].ej[0], 0)), CAMBIA, k);
  }
});

test("marcaCambio: undefined y cadena vacía cuentan como igual", () => {
  const b = plano(dias([{ id: "s", reps: "" }]));
  montar({ fichas: fichas(), borrador: b, enviados: { c1: plano(dias([{ id: "s" }])) } });
  assert.equal(marcaCambio(b, { id: "s", reps: "" }, 0), "");
});

test("marcaCambio: cambia la nota general del ejercicio (con trim) → cambia / igual", () => {
  const e = { id: "s" };
  const antes = plano(dias([e]), { notas: { s: "hola" } });
  let b = plano(dias([e]), { notas: { s: "adiós" } });
  montar({ fichas: fichas(), borrador: b, enviados: { c1: antes } });
  assert.equal(String(marcaCambio(b, e, 0)), CAMBIA);
  b = plano(dias([e]), { notas: { s: "  hola " } });
  montar({ fichas: fichas(), borrador: b, enviados: { c1: antes } });
  assert.equal(marcaCambio(b, e, 0), "");
});

test("marcaCambio: cambia el peso → cambia", () => {
  const e = { id: "c" };
  const b = plano(dias([e]), { pesos: { c: { kg: 5 } } });
  montar({ fichas: fichas(), borrador: b, enviados: { c1: plano(dias([e]), { pesos: { c: { kg: 4 } } }) } });
  assert.equal(String(marcaCambio(b, e, 0)), CAMBIA);
});

test("marcaCambio: no está en el día d → busca en el primer día donde salía", () => {
  const e = { id: "s", series: 3 };
  const enviado = plano([{ n: "A", bloques: [{ n: "B", ej: [] }] }, { n: "B", bloques: [{ n: "B", ej: [{ ...e }] }] }]);
  const b = plano(dias([], [e]));
  montar({ fichas: fichas(), borrador: b, enviados: { c1: enviado } });
  assert.equal(marcaCambio(b, e, 0), "");
  assert.equal(String(marcaCambio(b, { ...e, series: 4 }, 0)), CAMBIA);
});

test("marcaCambio: día d inexistente en el enviado → busca en los demás", () => {
  const e = { id: "s", series: 3 };
  const b = plano(dias([e], [e]));
  montar({ fichas: fichas(), borrador: b, enviados: { c1: plano(dias([{ ...e }])) } });
  assert.equal(marcaCambio(b, e, 1), "");
});

test("quitadosDelEnviado: sin enviado → []", () => {
  const b = plano(dias([{ id: "s" }]));
  montar({ fichas: fichas(), borrador: b });
  assert.deepEqual(quitadosDelEnviado(b), []);
});

test("quitadosDelEnviado: nombres de los que ya no están, de cualquier día", () => {
  const b = plano(dias([{ id: "s" }]));
  const enviado = plano(dias([{ id: "s" }, { id: "s2" }], [{ id: "t" }]));
  montar({ fichas: fichas(), borrador: b, enviados: { c1: enviado } });
  assert.deepEqual(quitadosDelEnviado(b), ["Prensa", "Plancha"]);
});

test("quitadosDelEnviado: ficha ya no en la biblioteca → nombre de enviado.fichas", () => {
  const b = plano(dias([]));
  const enviado = { ...plano(dias([{ id: "zz" }])), fichas: { zz: { n: "Fantasma" } } };
  montar({ fichas: fichas(), borrador: b, enviados: { c1: enviado } });
  assert.deepEqual(quitadosDelEnviado(b), ["Fantasma"]);
});

test("quitadosDelEnviado: ejercicio movido de día → no cuenta como quitado", () => {
  const b = plano(dias([], [{ id: "s" }]));
  montar({ fichas: fichas(), borrador: b, enviados: { c1: plano(dias([{ id: "s" }])) } });
  assert.deepEqual(quitadosDelEnviado(b), []);
});

test("diaNuevo: nombre Día A/B/C", () => {
  assert.equal(diaNuevo(0).n, "Día A");
  assert.equal(diaNuevo(1).n, "Día B");
  assert.equal(diaNuevo(2).n, "Día C");
});

test("diaNuevo: 4 bloques con ej vacío", () => {
  const d = diaNuevo(0);
  assert.deepEqual(d.bloques.map(x => x.n), ["Movilidad", "Cardio", "Fuerza", "Core"]);
  assert.ok(d.bloques.every(x => Array.isArray(x.ej) && x.ej.length === 0));
  assert.equal(d.bloques[1].elegir, true);
});

test("diaNuevo: no comparte arrays entre llamadas ni entre bloques", () => {
  const a = diaNuevo(0), b = diaNuevo(0);
  a.bloques[0].ej.push({ id: "s" });
  assert.equal(b.bloques[0].ej.length, 0);
  assert.equal(a.bloques[1].ej.length, 0);
  assert.notEqual(a.bloques[0].ej, a.bloques[1].ej);
});

const claves = ej => columnasDe(ej).map(c => c[0]);

test("columnasDe: srp → columnas de srp (incluye peso, des, esf)", () => {
  montar({ fichas: fichas() });
  const k = claves([{ id: "s" }]);
  for (const x of ["peso", "des", "esf"]) assert.ok(k.includes(x), x);
});

test("columnasDe: t no tiene peso pero sí des y esf", () => {
  montar({ fichas: fichas() });
  const k = claves([{ id: "t" }]);
  assert.ok(!k.includes("peso"));
  assert.ok(k.includes("des") && k.includes("esf"));
});

test("columnasDe: chk tiene peso pero no des ni esf", () => {
  montar({ fichas: fichas() });
  const k = claves([{ id: "c" }]);
  assert.ok(k.includes("peso"));
  assert.ok(!k.includes("des") && !k.includes("esf"));
});

test("columnasDe: mezcla → unión de columnas", () => {
  montar({ fichas: fichas() });
  const k = claves([{ id: "t" }, { id: "c" }]);
  assert.ok(k.includes("peso") && k.includes("des") && k.includes("esf"));
  assert.ok(claves([{ id: "s" }]).every(x => k.includes(x)) && k.includes("desc"));
});

test("columnasDe: vacío → []", () => {
  montar({ fichas: fichas() });
  assert.deepEqual(columnasDe([]), []);
});

test("columnasDe: ficha desconocida → como srp", () => {
  montar({ fichas: fichas() });
  assert.deepEqual(claves([{ id: "no-existe" }]), claves([{ id: "s" }]));
});

test("entradaDe: srp sin def → 3 × 10 con descanso por defecto", () => {
  montar({ fichas: fichas() });
  assert.deepEqual(entradaDe("s2"), { id: "s2", series: 3, reps: "10", des: DESCANSO });
});

test("entradaDe: srp con def → pisa series, reps y des", () => {
  montar({ fichas: fichas() });
  assert.deepEqual(entradaDe("s"), { id: "s", series: 4, reps: "8", des: 120 });
});

test("entradaDe: t → des por defecto y def de series y desc", () => {
  montar({ fichas: fichas() });
  assert.deepEqual(entradaDe("t"), { id: "t", des: DESCANSO, series: 2, desc: "30 s" });
});

test("entradaDe: chk sin def → solo id; con def → series, reps, des", () => {
  montar({ fichas: fichas() });
  assert.deepEqual(entradaDe("c"), { id: "c" });
  assert.deepEqual(entradaDe("c2"), { id: "c2", series: 1, reps: "5", des: 30 });
});

test("entradaDe: ignora claves de def que no son de su reg", () => {
  montar({ fichas: { x: { n: "X", reg: "t", def: { reps: "9", series: 2 } } } });
  assert.deepEqual(entradaDe("x"), { id: "x", des: DESCANSO, series: 2 });
});

test("resumen: chk sin nada → Casilla", () => {
  assert.equal(resumen({}, { reg: "chk" }), "Casilla");
});

test("resumen: chk con series y reps, y kg con coma", () => {
  assert.equal(resumen({ series: 3, reps: "10" }, { reg: "chk" }, 2.5), "3 × 10 · 2,5 kg");
  assert.equal(resumen({}, { reg: "chk" }, 5), "5 kg");
  assert.equal(resumen({ series: 3 }, { reg: "chk" }), "3 × —");
});

test("resumen: chk con kg 0 → «0 kg» (0 no es undefined)", () => {
  assert.equal(resumen({}, { reg: "chk" }, 0), "0 kg");
});

test("resumen: srp usa reps; sin datos → — × —", () => {
  assert.equal(resumen({ series: 3, reps: "10" }, { reg: "srp" }), "3 × 10");
  assert.equal(resumen({}, { reg: "srp" }), "— × —");
});

test("resumen: t usa desc, no reps", () => {
  assert.equal(resumen({ series: 2, desc: "30 s", reps: "9" }, { reg: "t" }), "2 × 30 s");
});

test("resumen: t sin series → solo el tiempo; sin nada → — × —", () => {
  assert.equal(resumen({ desc: "8 min" }, { reg: "t" }), "8 min");
  assert.equal(resumen({ desc: "8 min", des: 90 }, { reg: "t" }), "8 min · descanso 1:30");
  assert.equal(resumen({}, { reg: "t" }), "— × —");
});

test("resumen: descanso por defecto no se muestra; otro sí (m:ss)", () => {
  assert.equal(resumen({ series: 3, reps: "10", des: DESCANSO }, { reg: "srp" }), "3 × 10");
  assert.equal(resumen({ series: 3, reps: "10", des: 90 }, { reg: "srp" }), "3 × 10 · descanso 1:30");
  assert.equal(resumen({ series: 3, reps: "10", des: 0 }, { reg: "srp" }), "3 × 10 · descanso 0:00");
});

test("resumen: esfuerzo, incluido 0, después del descanso", () => {
  assert.equal(resumen({ series: 3, reps: "10", des: 90, esf: 8 }, { reg: "srp" }), "3 × 10 · descanso 1:30 · esfuerzo 8");
  assert.equal(resumen({ series: 3, reps: "10", esf: 0 }, { reg: "srp" }), "3 × 10 · esfuerzo 0");
});

test("resumen: esfuerzo null o ausente no se dice", () => {
  for (const esf of [null, undefined]) assert.equal(resumen({ series: 3, reps: "10", esf }, { reg: "srp" }), "3 × 10", String(esf));
});

test("descanso: des undefined → campos vacíos con placeholder del defecto", () => {
  const h = String(descanso({}));
  assert.match(h, /id="m-c-desm"[^>]*value=""/);
  assert.match(h, /id="m-c-dess"[^>]*value=""/);
  assert.match(h, /placeholder="1"/);
  assert.match(h, /placeholder="00"/);
});

test("descanso: con valor → minutos y segundos con 2 cifras", () => {
  const h = String(descanso({ des: 125 }));
  assert.match(h, /id="m-c-desm"[^>]*value="2"/);
  assert.match(h, /id="m-c-dess"[^>]*value="05"/);
});

test("descanso: 0 s → 0 min y 00 s (no vacío)", () => {
  const h = String(descanso({ des: 0 }));
  assert.match(h, /id="m-c-desm"[^>]*value="0"/);
  assert.match(h, /id="m-c-dess"[^>]*value="00"/);
});

// libre.js no se puede importar aquí (pinta al cargarse): se mira su texto.
test("almacén de Libre: el que monta libre.js trae todo lo que usa movil-libre.js", () => {
  const fuente = f => readFileSync(new URL(`../editor/${f}`, import.meta.url), "utf8");
  const montado = /ponerAlmacen\(\{([\s\S]*?)\n\}\);/.exec(fuente("libre.js"))[1];
  const usa = new Set([...fuente("movil-libre.js").matchAll(/\balmacen\.(\w+)/g)].map(m => m[1]));
  assert.deepEqual([...usa].filter(k => !new RegExp(`^\\s*${k}\\b`, "m").test(montado)), []);
});

const aviso = d => String(biblioteca.avisoDuracion(d));

test("avisoDuracion: vacío o con tiempo reconocible → nada", () => {
  for (const d of [undefined, "", "   ", "10 min", "30 s", "1:30", "10'", "8-12 min", "10 min suave"]) assert.equal(aviso(d), "", String(d));
});

test("avisoDuracion: número o rango sin unidad → pregunta, con botones de min y s que ya valen", () => {
  for (const d of ["10", "30-60", "10 a 20", "1,5", " 10 "]) {
    const h = aviso(d), x = d.trim();
    assert.match(h, /¿Minutos o segundos\?/, d);
    const botones = [...h.matchAll(/data-a="conUnidad" data-v="([^"]*)"/g)].map(b => b[1]);
    assert.deepEqual(botones, [`${x} min`, `${x} s`], d);
    for (const b of botones) assert.equal(aviso(b), "", b);
  }
});

test("avisoDuracion: otro texto sin tiempo → no lo encuentra, sin botones", () => {
  for (const d of ["suave", "5 min/km"]) {
    const h = aviso(d);
    assert.match(h, /no encuentra el tiempo/, d);
    assert.doesNotMatch(h, /<button/, d);
  }
});

test("avisoDuracion: el HTML del texto no sale sin escapar", () => {
  assert.doesNotMatch(aviso("<b>x"), /<b>/);
});

test("avisoDuracion: el plan y el móvil lo pintan bajo la duración", () => {
  const b = plano(dias([{ id: "t", desc: "10" }]), { cli: "c1", notas: {}, pautas: [] });
  montar({ fichas: fichas(), borrador: b });
  Object.assign(estado.v, { cli: "c1", dia: 0 });
  movil.m.ej = "t";
  for (const [h, id] of [[String(plan.pantPlan()), "d-0-0-avisa"], [String(movil.PANT.dia()), "m-c-desc-avisa"]])
    assert.match(h, new RegExp(`id="${id}"[^>]*>\\s*<p>¿Minutos o segundos\\?`), id);
  movil.m.ej = null;
});
