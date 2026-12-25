import { test } from "node:test";
import assert from "node:assert/strict";
import { ErrorPlan, ErrorVersion, validarPlan } from "../nucleo/formato.js?v=0.9.2";
import { exportarPersonal, leerPersonal, leerArchivo, exportarCopia, V_PERSONAL } from "../nucleo/archivo.js?v=0.9.2";
import { estadoVacio } from "../nucleo/estado.js?v=0.9.2";
import { planEjemplo } from "./plan-ejemplo.js";
import { ID_MALO, OTROS_MALOS, ID_LARGO, SITIOS_PLAN } from "./ids-malos.js";
import { PLAN_MALOS, PLAN_EDITOR_MALOS, PLAN_BUENOS, PLAN_EDITOR_BUENOS, BORRADOR_MALOS, BORRADOR_BUENOS, borradorEjemplo,
  FICHA_MALAS, FICHA_BUENAS, ESTADO_MALOS, ESTADO_BUENOS, PLAN_NUMERO_LARGO, INF, conInf } from "./tipos-malos.js";

const AJENO = "No es un archivo de EguneFit";
const FECHA = "2026-12-17";
const TIPOS = ["plan", "personal"], LECTORES = { personal: leerPersonal };
const borrador = { cli: "Ana", rev: 3, pautas: [], pesos: {}, dias: [{ bloques: [{ ej: [] }] }] };
const datos = (extra = {}) => ({ id: "abc123def456", biblioteca: {}, borrador: null, enviado: null, ...extra });
const leer = d => leerArchivo(conInf(exportarPersonal(d, FECHA)), TIPOS, LECTORES);
const jsonCon = x => conInf(JSON.stringify({ app: "plan-entreno", tipo: "personal", v: V_PERSONAL, fecha: FECHA, datos: x }));
const leerJson = x => leerArchivo(jsonCon(x), TIPOS, LECTORES);

test("personal: ida y vuelta con borrador y enviado null", () => {
  const d = datos();
  assert.deepEqual(leer(d), { tipo: "personal", datos: d, fecha: FECHA });
});

test("personal: ida y vuelta completa (biblioteca, borrador y enviado)", () => {
  const d = datos({ biblioteca: { "c-zzz": { n: "Zzz", reg: "srp" } }, borrador, enviado: planEjemplo });
  assert.deepEqual(leer(d), { tipo: "personal", datos: d, fecha: FECHA });
});

test("personal: enApp no va en la copia, y si un archivo lo trae no se lee", () => {
  const d = datos({ enviado: planEjemplo });
  const texto = exportarPersonal({ ...d, enApp: planEjemplo }, FECHA);
  assert.equal("enApp" in JSON.parse(texto).datos, false);
  assert.deepEqual(leerJson({ ...d, enApp: planEjemplo }).datos, d);
});

test("personal: solo enviado, o solo borrador", () => {
  assert.deepEqual(leer(datos({ enviado: planEjemplo })).datos.enviado, planEjemplo);
  assert.deepEqual(leer(datos({ borrador })).datos.borrador, borrador);
});

test("personal: dañada da ErrorPlan", () => {
  const malos = [
    { biblioteca: {}, borrador: null, enviado: null },
    datos({ id: "" }),
    datos({ biblioteca: [] }),
    datos({ biblioteca: null }),
    datos({ biblioteca: { "c-x": { n: "X", reg: "otro" } } }),
    datos({ biblioteca: { "c-x": { n: "X" } } }),
    datos({ borrador: { ...borrador, dias: undefined } }),
    datos({ borrador: { ...borrador, dias: [{}] } }),
    datos({ enviado: { v: 1 } }),
    datos({ enviado: { ...planEjemplo, dias: "x" } }),
  ];
  malos.forEach((m, i) => assert.throws(() => leerJson(m), e => e instanceof ErrorPlan && !(e instanceof ErrorVersion), `caso ${i}`));
  assert.throws(() => leerArchivo(JSON.stringify({ app: "plan-entreno", tipo: "personal", v: 1, datos: null }), TIPOS, LECTORES), ErrorPlan);
});

test("personal: v mayor que V_PERSONAL da ErrorVersion", () => {
  const t = JSON.stringify({ app: "plan-entreno", tipo: "personal", v: V_PERSONAL + 1, fecha: FECHA, datos: datos() });
  assert.throws(() => leerArchivo(t, TIPOS, LECTORES), ErrorVersion);
});

test("personal: la app la rechaza como ajena", () => {
  const t = exportarPersonal(datos(), FECHA);
  assert.throws(() => leerArchivo(t, ["plan", "copia"]), e => e instanceof ErrorPlan && e.message === AJENO);
});

test("personal: el editor de Libre rechaza la copia del móvil y la de otro editor", () => {
  const copia = exportarCopia(estadoVacio(), FECHA);
  const otra = JSON.stringify({ app: "plan-entreno", tipo: "editor", fecha: FECHA, editor: {} });
  for (const t of [copia, otra]) {
    assert.throws(() => leerArchivo(t, TIPOS, LECTORES), e => e instanceof ErrorPlan && e.message === AJENO);
  }
});

// ---------- historial del móvil ----------

const movilOk = { fecha: "2026-12-15", registros: [{ fecha: "2026-12-10", id: "f1", hecho: true, peso: 12 }], nombres: { f9: "Prensa" } };

test("personal: ida y vuelta con movil", () => {
  const r = leer(datos({ movil: movilOk }));
  assert.deepEqual(r.datos.movil, movilOk);
  assert.equal(r.fecha, FECHA);
});

test("personal: sin movil el resultado no lleva la clave", () => {
  const r = leer(datos());
  assert.equal("movil" in r.datos, false);
});

test("personal: movil mal formado es Copia dañada", () => {
  const malos = [
    null, "x", [], 5,
    { ...movilOk, fecha: 20261215 },
    { registros: movilOk.registros, nombres: {} },
    { ...movilOk, registros: "x" },
    { ...movilOk, registros: [null] },
    { ...movilOk, registros: [{ id: "f1" }] },
    { ...movilOk, registros: [{ fecha: "2026-12-10" }] },
    { ...movilOk, registros: [{ fecha: "2026-12-10", id: 3 }] },
    { ...movilOk, nombres: null },
    { ...movilOk, nombres: "x" },
    { fecha: "2026-12-15", registros: [] },
  ];
  malos.forEach((m, i) => assert.throws(() => leerJson(datos({ movil: m })),
    e => e instanceof ErrorPlan && !(e instanceof ErrorVersion) && e.message === "Copia dañada", `caso ${i}`));
});

test("personal: fecha del archivo que no es AAAA-MM-DD sale undefined; si lo es, se conserva", () => {
  for (const f of [123, "ayer", "2026-1-5"]) {
    const t = JSON.stringify({ app: "plan-entreno", tipo: "personal", v: V_PERSONAL, fecha: f, datos: datos() });
    assert.equal(leerArchivo(t, TIPOS, LECTORES).fecha, undefined);
  }
  assert.equal(leer(datos()).fecha, FECHA);
});

test("copia: fecha que no es AAAA-MM-DD sale undefined; si lo es, se conserva", () => {
  const base = JSON.parse(exportarCopia(estadoVacio(), FECHA));
  assert.equal(leerArchivo(JSON.stringify(base)).fecha, FECHA);
  for (const f of [123, "ayer"]) assert.equal(leerArchivo(JSON.stringify({ ...base, fecha: f })).fecha, undefined);
});

test("personal: movil con fecha (suya o de un registro) que no es AAAA-MM-DD es Copia dañada", () => {
  for (const m of [
    { ...movilOk, fecha: "ayer" },
    { ...movilOk, fecha: "2026-1-5" },
    { ...movilOk, registros: [{ fecha: "ayer", id: "f1" }] },
  ]) assert.throws(() => leerJson(datos({ movil: m })), e => e instanceof ErrorPlan && e.message === "Copia dañada");
});

// ---------- ids ----------

const ficha = (extra = {}) => ({ n: "X", reg: "srp", ...extra });
const conBorrador = poner => {
  const b = { ...structuredClone(borrador), id: "abc123def456", notas: {} };
  poner(b);
  return datos({ borrador: b });
};
const conMovil = (registro = {}, nombres = movilOk.nombres) =>
  datos({ movil: { ...movilOk, registros: [{ fecha: "2026-12-10", id: "f1", ...registro }], nombres } });
const SITIOS = [
  ["id", id => datos({ id })],
  ["clave de la biblioteca", id => datos({ biblioteca: Object.fromEntries([[id, ficha()]]) })],
  ["alt de una ficha", id => datos({ biblioteca: { "c-x": ficha({ alt: [id] }) } })],
  ["alt de una ficha de base", id => datos({ biblioteca: { b1: { alt: [id] } } })],
  ["id del borrador", id => conBorrador(b => { b.id = id; })],
  ["clave de pesos del borrador", id => conBorrador(b => { b.pesos = { [id]: { kg: 5, rev: 1 } }; })],
  ["clave de notas del borrador", id => conBorrador(b => { b.notas = { [id]: "Nota" }; })],
  ["ej del borrador", id => conBorrador(b => { b.dias[0].bloques[0].ej.push({ id }); })],
  ...SITIOS_PLAN.map(([sitio, poner]) => [`enviado: ${sitio}`, id => {
    const p = structuredClone(planEjemplo);
    poner(p, id);
    validarPlan(p);
    return datos({ enviado: p });
  }]),
  ["id de un registro del móvil", id => conMovil({ id })],
  ["por de un registro del móvil", id => conMovil({ por: id })],
  ["clave de nombres del móvil", id => conMovil({}, Object.fromEntries([[id, "Prensa"]]))],
];
const danada = e => e instanceof ErrorPlan && !(e instanceof ErrorVersion) && e.message === "Copia dañada";

for (const [sitio, poner] of SITIOS) {
  test(`ids: personal con un id raro (${sitio}) → «Copia dañada»`, () => {
    assert.throws(() => leer(poner(ID_MALO)), danada);
  });
}

test("ids: en personal, vacío, del prototipo, con espacio, tilde o salto de línea → ErrorPlan", () => {
  for (const id of OTROS_MALOS) {
    assert.throws(() => leer(datos({ biblioteca: Object.fromEntries([[id, ficha()]]) })), danada, JSON.stringify(id));
  }
});

test("ids: en personal, un id largo válido y los datos sin ids raros se leen igual", () => {
  for (const d of [datos({ borrador, enviado: planEjemplo, movil: movilOk }), ...SITIOS.map(([, poner]) => poner(ID_LARGO))]) {
    assert.deepEqual(leer(d).datos, d);
  }
});

test("ids: en personal se toleran notas que no son objeto", () => {
  const d = datos({ borrador: { ...borrador, notas: 5 } });
  assert.deepEqual(leer(d).datos, d);
});

// ---------- tipos y topes ----------

const poniendo = (base, poner) => { const x = structuredClone(base); poner(x); return x; };
const conFichas = extra => [["propia", datos({ biblioteca: { "c-x": ficha(extra) } })], ["de base", datos({ biblioteca: { b1: extra } })]];

for (const [caso, poner] of [...PLAN_MALOS, ...PLAN_EDITOR_MALOS]) {
  test(`tipos: personal, enviado con ${caso} → ErrorPlan`, () => {
    assert.throws(() => leer(datos({ enviado: poniendo(planEjemplo, poner) })), ErrorPlan);
  });
}

for (const [caso, poner] of [...PLAN_BUENOS, ...PLAN_EDITOR_BUENOS]) {
  test(`tipos: personal, enviado con ${caso} se lee`, () => {
    leer(datos({ enviado: poniendo(planEjemplo, poner) }));
  });
}

for (const [caso, poner] of PLAN_NUMERO_LARGO) {
  test(`tipos: personal, enviado con ${caso} se lee igual`, () => {
    const d = datos({ enviado: poniendo(planEjemplo, poner) });
    assert.deepEqual(leer(d).datos, d);
  });
}

for (const [caso, poner] of BORRADOR_MALOS) {
  test(`tipos: personal, borrador con ${caso} → ErrorPlan`, () => {
    assert.throws(() => leer(datos({ borrador: poniendo(borradorEjemplo(), poner) })), ErrorPlan);
  });
}

for (const [caso, poner] of BORRADOR_BUENOS) {
  test(`tipos: personal, borrador con ${caso} se lee igual`, () => {
    const d = datos({ borrador: poniendo(borradorEjemplo(), poner) });
    assert.deepEqual(leer(d).datos, d);
  });
}

for (const [caso, extra] of FICHA_MALAS) {
  test(`tipos: personal, ficha de la biblioteca con ${caso} → ErrorPlan`, () => {
    for (const [cual, d] of conFichas(extra)) assert.throws(() => leer(d), ErrorPlan, cual);
  });
}

for (const [caso, extra] of FICHA_BUENAS) {
  test(`tipos: personal, ficha de la biblioteca con ${caso} se lee igual`, () => {
    for (const [, d] of conFichas(extra)) assert.deepEqual(leer(d).datos, d);
  });
}

// movil no tiene pesos, y sus nombres son obligatorios (los casos de «nombres» ausente, null o 5 son solo de la copia).
const sinPesos = casos => casos.filter(([c]) => !c.startsWith("pesos") && !c.startsWith("nombres "));

for (const [caso, poner] of sinPesos(ESTADO_MALOS)) {
  test(`tipos: personal, movil con ${caso} → ErrorPlan`, () => {
    assert.throws(() => leer(datos({ movil: poniendo(movilOk, poner) })), ErrorPlan);
  });
}

for (const [caso, poner] of sinPesos(ESTADO_BUENOS)) {
  test(`tipos: personal, movil con ${caso} se lee igual`, () => {
    const d = datos({ movil: poniendo(movilOk, poner) });
    assert.deepEqual(leer(d).datos, d);
  });
}

for (const campo of ["peso", "reps", "series", "tot", "ps", "esf", "min", "seg"]) {
  for (const [que, valor] of [["que es texto", "3"], ["que es un objeto", { a: 1 }], ["infinito", INF]]) {
    test(`tipos: personal, movil con un registro con ${campo} ${que} → ErrorPlan`, () => {
      assert.throws(() => leer(conMovil({ [campo]: valor })), ErrorPlan);
    });
  }
}
