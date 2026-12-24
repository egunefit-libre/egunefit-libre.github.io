import { test } from "node:test";
import assert from "node:assert/strict";
import { ZONAS, BIBLIOTECA, buscarEjercicio, sinonimoDe, zonaDe, entradaDe, porSinonimo } from "../nucleo/biblioteca.js";
import { idPropio } from "../nucleo/estado.js";
import { normal } from "../comun/texto.js";

const nombres = r => r.map(e => e.n);
const entrada = n => BIBLIOTECA.find(e => e.n === n);

// ---------- buscarEjercicio ----------

test("buscar: «press ban» → las tres de banca (por palabras) en el orden de la biblioteca", () => {
  const r = buscarEjercicio("press ban");
  assert.deepEqual(nombres(r).slice(0, 3), ["Press de banca", "Press de banca con mancuernas", "Press de banca inclinado"]);
});

test("buscar: «PRESS DE BANCA» y «préss de banca» → primera «Press de banca»", () => {
  assert.equal(buscarEjercicio("PRESS DE BANCA")[0].n, "Press de banca");
  assert.equal(buscarEjercicio("préss de banca")[0].n, "Press de banca");
});

test("buscar: devuelve los mismos objetos de BIBLIOTECA", () => {
  const r = buscarEjercicio("press de banca");
  assert.equal(r[0], entrada("Press de banca"));
  assert.ok(r.every(e => BIBLIOTECA.includes(e)));
});

test("buscar: «sentadilla copa» → «Sentadilla goblet» (por sinónimo)", () => {
  assert.deepEqual(nombres(buscarEjercicio("sentadilla copa")), ["Sentadilla goblet"]);
});

test("buscar: «gato» y «camello» → «Gato-camello» (el guion separa palabras)", () => {
  assert.equal(buscarEjercicio("gato")[0].n, "Gato-camello");
  assert.equal(buscarEjercicio("camello")[0].n, "Gato-camello");
  assert.equal(buscarEjercicio("gato-cam")[0].n, "Gato-camello");
});

test("buscar: «remo» → como mucho 6 y la primera empieza por «Remo»", () => {
  const r = buscarEjercicio("remo");
  assert.equal(r.length, 6);
  assert.ok(r[0].n.startsWith("Remo"));
});

test("buscar: max = 2 limita", () => {
  assert.equal(buscarEjercicio("remo", 2).length, 2);
});

test("buscar: texto vacío o solo espacios → []", () => {
  assert.deepEqual(buscarEjercicio(""), []);
  assert.deepEqual(buscarEjercicio("   "), []);
});

test("buscar: «xyzzy» → []", () => {
  assert.deepEqual(buscarEjercicio("xyzzy"), []);
});

test("buscar: «peso» → empieza por el texto, luego por palabras, luego por sinónimo", () => {
  assert.deepEqual(nombres(buscarEjercicio("peso")), [
    "Peso muerto", "Peso muerto rumano", "Peso muerto rumano con mancuernas", "Peso muerto a una pierna",
    "Sentadilla con peso corporal", // por palabras (va antes en la biblioteca, pero después de las que empiezan por «peso»)
    "Paseo del granjero", // solo por el sinónimo «paseo con peso»
  ]);
});

test("buscar: una entrada sale una sola vez", () => {
  const r = buscarEjercicio("peso", 50);
  assert.equal(new Set(r).size, r.length);
});

test("buscar: cada palabra escrita debe coincidir (no basta una)", () => {
  assert.deepEqual(buscarEjercicio("press xyzzy"), []);
});

// ---------- sinonimoDe ----------

test("sinonimoDe: Sentadilla goblet + «copa» → «sentadilla copa»", () => {
  assert.equal(sinonimoDe(entrada("Sentadilla goblet"), "copa"), "sentadilla copa");
});

test("sinonimoDe: Sentadilla goblet + «goblet» (coincide el nombre) → undefined", () => {
  assert.equal(sinonimoDe(entrada("Sentadilla goblet"), "goblet"), undefined);
});

test("sinonimoDe: texto vacío → undefined", () => {
  assert.equal(sinonimoDe(entrada("Sentadilla goblet"), ""), undefined);
  assert.equal(sinonimoDe(entrada("Sentadilla goblet"), "  "), undefined);
});

test("sinonimoDe: nada coincide → undefined", () => {
  assert.equal(sinonimoDe(entrada("Sentadilla goblet"), "xyzzy"), undefined);
});

test("sinonimoDe: Press de banca + «bench» → «bench press»", () => {
  assert.equal(sinonimoDe(entrada("Press de banca"), "bench"), "bench press");
});

// ---------- entradaDe ----------

test("entradaDe: «Press de banca» → el mismo objeto de BIBLIOTECA", () => {
  assert.equal(entradaDe("Press de banca"), entrada("Press de banca"));
});

test("entradaDe: sinónimo exacto («press banca», «  SENTADILLA COPA  »)", () => {
  assert.equal(entradaDe("press banca"), entrada("Press de banca"));
  assert.equal(entradaDe("  SENTADILLA COPA  "), entrada("Sentadilla goblet"));
});

test("entradaDe: «fondos en cajon» (sin acento ni mayúsculas) → «Fondos en cajón»", () => {
  assert.equal(entradaDe("fondos en cajon"), entrada("Fondos en cajón"));
});

test("entradaDe: un prefijo o palabras sueltas no valen", () => {
  assert.equal(entradaDe("press ban"), undefined);
  assert.equal(entradaDe("banca"), undefined);
});

test("entradaDe: desconocido, vacío o solo espacios → undefined", () => {
  assert.equal(entradaDe("Algo inventado"), undefined);
  assert.equal(entradaDe(""), undefined);
  assert.equal(entradaDe("   "), undefined);
});

// ---------- zonaDe ----------

test("zonaDe: «Fondos en cajón» → 3 (Brazos)", () => {
  assert.equal(zonaDe("Fondos en cajón"), 3);
});

test("zonaDe: «fondos en cajon» (sin acento ni mayúsculas) → 3", () => {
  assert.equal(zonaDe("fondos en cajon"), 3);
});

test("zonaDe: «press banca» (sinónimo) → 0 (Pecho)", () => {
  assert.equal(zonaDe("press banca"), 0);
});

test("zonaDe: «Algo inventado» → -1", () => {
  assert.equal(zonaDe("Algo inventado"), -1);
});

test("zonaDe: coincide el nombre entero, no un prefijo", () => {
  assert.equal(zonaDe("press de"), -1);
});

test("zonaDe: reparto de algunas entradas por zona", () => {
  const esperado = {
    "Flexiones": "Pecho",
    "Fondos en paralelas": "Pecho",
    "Flexiones en pica": "Hombros",
    "Face pull": "Hombros",
    "Encogimientos de hombros": "Hombros",
    "Hiperextensiones": "Espalda",
    "Remo invertido": "Espalda",
    "Hip thrust": "Glúteos e isquios",
    "Abducción de cadera en máquina": "Glúteos e isquios",
    "Elevación de talones": "Piernas",
    "Sentadilla búlgara": "Piernas",
    "Paseo del granjero": "Core",
    "Gato-camello": "Movilidad",
  };
  for (const [nombre, zona] of Object.entries(esperado)) {
    assert.equal(zonaDe(nombre), ZONAS.indexOf(zona), `${nombre} → ${zona}`);
  }
});

// ---------- integridad de los datos ----------

test("datos: idPropio de cada nombre es único y no vacío", () => {
  const ids = BIBLIOTECA.map(e => idPropio(e.n));
  assert.ok(ids.every(id => id && id !== "c-"));
  const repetidos = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepEqual(repetidos, []);
});

test("datos: ningún sinónimo es igual al nombre de otra entrada", () => {
  const nombresNorm = new Map(BIBLIOTECA.map(e => [normal(e.n), e.n]));
  const choques = [];
  for (const e of BIBLIOTECA) for (const s of e.sin ?? []) {
    const otro = nombresNorm.get(normal(s));
    if (otro) choques.push(`${e.n}: «${s}» = nombre de «${otro}»`);
  }
  assert.deepEqual(choques, []);
});

test("datos: ningún sinónimo se repite (dentro de una entrada ni entre entradas)", () => {
  const visto = new Map();
  const repetidos = [];
  for (const e of BIBLIOTECA) for (const s of e.sin ?? []) {
    const k = normal(s);
    if (visto.has(k)) repetidos.push(`«${s}» en «${visto.get(k)}» y «${e.n}»`);
    else visto.set(k, e.n);
  }
  assert.deepEqual(repetidos, []);
});

test("datos: nombres sin repetir (normalizados)", () => {
  const k = BIBLIOTECA.map(e => normal(e.n));
  assert.deepEqual(k.filter((x, i) => k.indexOf(x) !== i), []);
});

test("datos: ZONAS es exactamente la lista decidida", () => {
  assert.deepEqual(ZONAS, ["Pecho", "Espalda", "Hombros", "Brazos", "Piernas", "Glúteos e isquios", "Core", "Cardio", "Movilidad"]);
});

test("datos: zona entera dentro del rango de ZONAS", () => {
  const malos = BIBLIOTECA.filter(e => !Number.isInteger(e.zona) || e.zona < 0 || e.zona >= ZONAS.length).map(e => e.n);
  assert.deepEqual(malos, []);
});

test("datos: ninguna entrada conserva el campo «pat»", () => {
  const malos = BIBLIOTECA.filter(e => e.pat !== undefined).map(e => e.n);
  assert.deepEqual(malos, []);
});

test("datos: reg es «srp», «t» o «chk»", () => {
  const malos = BIBLIOTECA.filter(e => !["srp", "t", "chk"].includes(e.reg)).map(e => e.n);
  assert.deepEqual(malos, []);
});

test("datos: cada zona tiene al menos una entrada", () => {
  const vacios = ZONAS.filter((_, i) => !BIBLIOTECA.some(e => e.zona === i));
  assert.deepEqual(vacios, []);
});

test("datos: nombres de 40 caracteres como mucho (tope de nombre de la app)", () => {
  const largos = BIBLIOTECA.filter(e => e.n.length > 40).map(e => `${e.n} (${e.n.length})`);
  assert.deepEqual(largos, []);
});

test("datos: toda entrada tiene id string con formato «b» + número sin ceros a la izquierda", () => {
  const malos = BIBLIOTECA.filter(e => typeof e.id !== "string" || !/^b[1-9]\d*$/.test(e.id)).map(e => e.n);
  assert.deepEqual(malos, []);
});

test("datos: los id son únicos", () => {
  const ids = BIBLIOTECA.map(e => e.id);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});

test("datos: id fijos de cuatro entradas (detectan una renumeración accidental)", () => {
  assert.equal(entrada("Press de banca")?.id, "b1");
  assert.equal(entrada("Sentadilla a cajón")?.id, "b38");
  assert.equal(entrada("Gato-camello")?.id, "b91");
  assert.equal(entrada("Estiramiento de pectoral")?.id, "b100");
});

// ---------- esBase, deBase, conBase, cambiosDeBase ----------

const nuevos = await import("../nucleo/biblioteca.js");   // por espacio de nombres: si aún no existe, falla el test y no la carga
const B1 = entrada("Press de banca");

test("esBase: «b1» sí; «b9999», «e5» y undefined no", () => {
  assert.equal(nuevos.esBase("b1"), true);
  assert.equal(nuevos.esBase("b100"), true);
  assert.equal(nuevos.esBase("b9999"), false);
  assert.equal(nuevos.esBase("e5"), false);
  assert.equal(nuevos.esBase(undefined), false);
});

test("deBase: devuelve el mismo objeto de BIBLIOTECA o undefined", () => {
  assert.equal(nuevos.deBase("b1"), B1);
  assert.equal(nuevos.deBase("e1"), undefined);
  assert.equal(nuevos.deBase(undefined), undefined);
});

test("conBase: biblioteca vacía → una entrada por ejercicio de base, con n, zona, reg y base", () => {
  const r = nuevos.conBase({});
  assert.equal(Object.keys(r).length, BIBLIOTECA.length);
  assert.deepEqual(r.b1, { n: B1.n, zona: B1.zona, reg: B1.reg, base: true });
  assert.ok(BIBLIOTECA.every(b => r[b.id].base === true && !("archivada" in r[b.id])));
});

test("conBase: un id del prototipo no encuentra ninguna ficha, y siguen las de base", () => {
  const r = nuevos.conBase({});
  for (const id of ["toString", "constructor", "valueOf"]) assert.equal(r[id], undefined, id);
  assert.equal(r.b1.n, B1.n);
});

test("conBase: las fichas propias salen tal cual (mismo objeto) y no muta la entrada", () => {
  const e1 = { n: "Zumba mía", reg: "t", zona: 7 };
  const bib = { e1 };
  const copia = structuredClone(bib);
  const r = nuevos.conBase(bib);
  assert.equal(r.e1, e1);
  assert.deepEqual(bib, copia);
  assert.notEqual(r, bib);
});

test("conBase: los cambios se mezclan; n en blanco → el de base; zona y reg siempre los de base", () => {
  const r = nuevos.conBase({
    b1: { n: "Mi press", vid: "https://youtu.be/abcdefghijk", nota: "Ojo", alt: ["e1"], def: { series: 4 }, zona: 5, reg: "t" },
    b2: { n: "   ", nota: "x" },
  });
  assert.deepEqual(r.b1, { n: "Mi press", vid: "https://youtu.be/abcdefghijk", nota: "Ojo", alt: ["e1"], def: { series: 4 },
    zona: B1.zona, reg: B1.reg, base: true });
  assert.equal(r.b2.n, entrada("Press de banca con mancuernas").n);
  assert.equal(r.b2.nota, "x");
});

test("conBase: oculta → archivada: true (y conserva oculta)", () => {
  const r = nuevos.conBase({ b1: { oculta: true } });
  assert.equal(r.b1.archivada, true);
  assert.equal(r.b1.oculta, true);
  assert.equal("archivada" in r.b2, false);
});

test("conBase: una propia no archivada con su nombre o un sinónimo tapa la de base (sin acentos ni mayúsculas)", () => {
  for (const n of ["Press de banca", "PRESS DE BANCA", "press banca", "préss de bánca"]) {
    const r = nuevos.conBase({ e1: { n, reg: "srp", zona: 0 } });
    assert.equal(r.b1.archivada, true, n);
    assert.equal("oculta" in r.b1, false, n);
    assert.equal("archivada" in r.b2, false, n);
  }
});

test("conBase: con la propia archivada, la de base vuelve; una propia con otro nombre no tapa nada", () => {
  assert.equal("archivada" in nuevos.conBase({ e1: { n: "Press de banca", reg: "srp", archivada: true } }).b1, false);
  assert.equal("archivada" in nuevos.conBase({ e1: { n: "Zumba mía", reg: "t" } }).b1, false);
});

test("cambiosDeBase: quita zona, reg, base y archivada; n igual al de base o en blanco", () => {
  const ficha = { n: B1.n, zona: 0, reg: "srp", base: true, archivada: true, vid: "https://youtu.be/abcdefghijk" };
  assert.deepEqual(nuevos.cambiosDeBase("b1", ficha), { vid: "https://youtu.be/abcdefghijk" });
  assert.deepEqual(nuevos.cambiosDeBase("b1", { ...ficha, n: "  " , nota: "x" }), { vid: "https://youtu.be/abcdefghijk", nota: "x" });
  assert.deepEqual(nuevos.cambiosDeBase("b1", { ...ficha, n: ` ${B1.n} ` }), { vid: "https://youtu.be/abcdefghijk" });
  assert.deepEqual(nuevos.cambiosDeBase("b1", { ...ficha, n: "Mi press" }).n, "Mi press");
});

test("cambiosDeBase: quita undefined y «»; oculta solo si es true", () => {
  assert.deepEqual(nuevos.cambiosDeBase("b1", { n: B1.n, vid: undefined, nota: "", oculta: true }), { oculta: true });
  assert.equal(nuevos.cambiosDeBase("b1", { n: B1.n, oculta: false, nota: "x" }).oculta, undefined);
  assert.equal("oculta" in nuevos.cambiosDeBase("b1", { n: B1.n, oculta: false, nota: "x" }), false);
});

test("cambiosDeBase: sin cambios → null; no muta", () => {
  const ficha = { n: B1.n, zona: 0, reg: "srp", base: true };
  const copia = structuredClone(ficha);
  assert.equal(nuevos.cambiosDeBase("b1", ficha), null);
  assert.equal(nuevos.cambiosDeBase("b1", { ...ficha, oculta: false, nota: "" }), null);
  assert.deepEqual(ficha, copia);
});

// ---------- SIN_ZONA, esZona, REG_DE_ZONA, ponerFicha ----------

import { SIN_ZONA, esZona, REG_DE_ZONA, ponerFicha, deBase } from "../nucleo/biblioteca.js";

test("SIN_ZONA: «Sin zona», y no es una de ZONAS", () => {
  assert.equal(SIN_ZONA, "Sin zona");
  assert.ok(!ZONAS.includes(SIN_ZONA));
});

test("esZona: enteros de 0 a ZONAS.length - 1", () => {
  assert.equal(esZona(0), true);
  assert.equal(esZona(ZONAS.length - 1), true);
  for (const x of [-1, ZONAS.length, 1.5, "2", NaN, null, undefined, [], {}]) assert.equal(esZona(x), false, String(x));
});

test("REG_DE_ZONA: Cardio (7) → tiempo, Movilidad (8) → casilla; el resto, sin entrada", () => {
  assert.equal(ZONAS[7], "Cardio");
  assert.equal(ZONAS[8], "Movilidad");
  assert.deepEqual(REG_DE_ZONA, { 7: "t", 8: "chk" });
  for (const z of [0, 1, 2, 3, 4, 5, 6]) assert.equal(REG_DE_ZONA[z], undefined);
});

test("ponerFicha: una propia se guarda entera, sin mutar la biblioteca", () => {
  const bib = { e1: { n: "A", zona: 0, reg: "srp" } }, antes = structuredClone(bib);
  const r = ponerFicha(bib, "e2", { n: "B", zona: 1, reg: "t" });
  assert.deepEqual(r, { e1: { n: "A", zona: 0, reg: "srp" }, e2: { n: "B", zona: 1, reg: "t" } });
  assert.deepEqual(bib, antes);
});

test("ponerFicha: una propia existente se sustituye", () => {
  const r = ponerFicha({ e1: { n: "A", zona: 0, reg: "srp" } }, "e1", { n: "A2", zona: 0, reg: "srp" });
  assert.deepEqual(r, { e1: { n: "A2", zona: 0, reg: "srp" } });
});

test("ponerFicha: una de base guarda solo lo cambiado (nota, oculta, nombre distinto)", () => {
  const id = BIBLIOTECA[0].id, n = deBase(id).n;
  assert.deepEqual(ponerFicha({}, id, { n, zona: 0, reg: "srp", base: true, nota: "Ojo" }), { [id]: { nota: "Ojo" } });
  assert.deepEqual(ponerFicha({}, id, { n, oculta: true }), { [id]: { oculta: true } });
  assert.deepEqual(ponerFicha({}, id, { n: "Otro nombre" }), { [id]: { n: "Otro nombre" } });
});

test("ponerFicha: una de base sin cambios (o con vacíos, «archivada» o el nombre de base) se quita", () => {
  const id = BIBLIOTECA[0].id, n = deBase(id).n;
  const bib = { [id]: { nota: "Ojo" }, e1: { n: "A", zona: 0, reg: "srp" } };
  assert.deepEqual(ponerFicha(bib, id, { n, zona: 0, reg: "srp", base: true, archivada: true, nota: "", vid: undefined }), { e1: bib.e1 });
  assert.deepEqual(ponerFicha(bib, id, { n: "  " }), { e1: bib.e1 });
});

// ---------- porSinonimo ----------

test("porSinonimo: «sentadilla copa», «COPA» y «sentadilla cópa» coinciden con el sinónimo de b36", () => {
  assert.equal(porSinonimo("b36", "sentadilla copa"), true);
  assert.equal(porSinonimo("b36", "COPA"), true);
  assert.equal(porSinonimo("b36", "sentadilla cópa"), true);
});

test("porSinonimo: el nombre no cuenta, solo los sinónimos", () => {
  assert.equal(porSinonimo("b36", "goblet"), false);
});

test("porSinonimo: un texto vacío o de espacios no coincide", () => {
  assert.equal(porSinonimo("b36", ""), false);
  assert.equal(porSinonimo("b36", "   "), false);
});

test("porSinonimo: un id que no es de base no coincide", () => {
  assert.equal(porSinonimo("c-sentadilla-copa", "copa"), false);
});

test("porSinonimo: con varios sinónimos vale cualquiera (b113 «rana»)", () => {
  assert.equal(porSinonimo("b113", "rana"), true);
});
