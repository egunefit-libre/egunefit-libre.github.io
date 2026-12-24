import { test } from "node:test";
import assert from "node:assert/strict";
import { ErrorPlan, validarPlan, TOPES } from "../nucleo/formato.js?v=0.9.0";
import { deEnlace, aEnlace, planParaEnviar } from "../nucleo/enlace.js";
import { generarPlan } from "../nucleo/edicion.js";
import { BIBLIOTECA, conBase } from "../nucleo/biblioteca.js";

const fichasEditor = () => ({
  e1: { n: "Sentadilla", cat: "Piernas", reg: "srp", nota: "Espalda recta", vid: "https://v/1", def: { series: 3, reps: "10", des: 90 }, alt: ["e2", "e3"] },
  e2: { n: "Prensa", cat: "Piernas", reg: "srp", alt: ["e4"] },
  e3: { n: "Archivada", reg: "srp", archivada: true },
  e4: { n: "Zancada", reg: "t" },
  e5: { n: "Plancha", reg: "t" },
  e6: { n: "Sin usar", reg: "chk" },
});

const borradorVacio = () => ({ v: 1, id: "c1", nom: "María", cli: "María", rev: 1, pautas: [], pesos: {}, dias: [] });

const borradorCon = (ej, extra = {}) => ({
  ...borradorVacio(), pesos: {},
  dias: [{ n: "Día 1", bloques: [{ n: "Principal", ej }] }], ...extra,
});

const base = id => BIBLIOTECA.find(b => b.id === id);

const FECHA = "2026-11-20";

const conNotas = (notas, ej = [{ id: "e1" }], extra = {}) => generarPlan(borradorCon(ej, { notas, ...extra }), conBase(fichasEditor()), "2026-11-20");

test("fueraDeTopes: generarPlan con 16 pautas con texto → ErrorPlan", () => {
  const pautas = Array.from({ length: 16 }, (_, i) => ({ t: `P${i + 1}`, x: "texto" }));
  assert.throws(() => generarPlan(borradorCon([{ id: "e1" }], { pautas }), conBase(fichasEditor()), "2026-11-20"), ErrorPlan);
});

test("generarPlan: copia solo las fichas usadas y sus alternativas no archivadas", () => {
  const plan = generarPlan(borradorCon([{ id: "e1", series: 3 }]), conBase(fichasEditor()), "2026-11-20");
  assert.deepEqual(Object.keys(plan.fichas).sort(), ["e1", "e2"]);   // e3 archivada, e4 (alt de e2), e5 y e6 no
  assert.deepEqual(plan.fichas.e1.alt, ["e2"]);
  assert.equal(plan.fecha, "2026-11-20");
});

test("generarPlan: una alternativa va sin su propio alt", () => {
  const plan = generarPlan(borradorCon([{ id: "e1" }]), conBase(fichasEditor()), "2026-11-20");
  assert.ok(!("alt" in plan.fichas.e2));
  assert.ok(!plan.fichas.e4);
});

test("generarPlan: si la alternativa también está en un día, sí lleva su alt (en cualquier orden)", () => {
  for (const ej of [[{ id: "e1" }, { id: "e2" }], [{ id: "e2" }, { id: "e1" }]]) {
    const plan = generarPlan(borradorCon(ej), conBase(fichasEditor()), "2026-11-20");
    assert.deepEqual(plan.fichas.e2.alt, ["e4"]);
    assert.ok(!("alt" in plan.fichas.e4));
    assert.deepEqual(plan.fichas.e1.alt, ["e2"]);
  }
});

test("generarPlan: las alternativas archivadas no van ni en alt ni en fichas; sin alternativas no queda alt", () => {
  const plan = generarPlan(borradorCon([{ id: "e1" }, { id: "e5" }]), conBase(fichasEditor()), "2026-11-20");
  assert.ok(!plan.fichas.e1.alt.includes("e3"));
  assert.ok(!("e3" in plan.fichas));
  assert.ok(!("alt" in plan.fichas.e5));
  const solo = { e1: { n: "X", reg: "srp", alt: ["e3"] }, e3: { n: "Arch", reg: "srp", archivada: true } };
  assert.ok(!("alt" in generarPlan(borradorCon([{ id: "e1" }]), conBase(solo), "2026-11-20").fichas.e1));
});

test("generarPlan: quita los bloques vacíos", () => {
  const b = borradorCon([{ id: "e1" }]);
  b.dias[0].bloques.push({ n: "Vacío", ej: [] });
  b.dias.push({ n: "Día 2", bloques: [{ n: "Nada", ej: [] }] });
  const plan = generarPlan(b, conBase(fichasEditor()), "2026-11-20");
  assert.equal(plan.dias.length, 1);   // el día que se queda sin bloques tampoco viaja
  assert.equal(plan.dias[0].bloques.length, 1);
});

test("generarPlan: quita los pesos de ejercicios que no viajan", () => {
  const b = borradorCon([{ id: "e1" }], { pesos: { e1: { kg: 20, rev: 1 }, e2: { kg: 30, rev: 1 }, e6: { kg: 5, rev: 1 } } });
  const plan = generarPlan(b, conBase(fichasEditor()), "2026-11-20");
  assert.deepEqual(Object.keys(plan.pesos).sort(), ["e1", "e2"]);   // e2 viaja como alternativa de e1
});

test("generarPlan: las fichas no llevan cat, def ni archivada, y sí n, reg, nota y vid", () => {
  const plan = generarPlan(borradorCon([{ id: "e1" }]), conBase(fichasEditor()), "2026-11-20");
  assert.deepEqual(plan.fichas.e1, { n: "Sentadilla", reg: "srp", nota: "Espalda recta", vid: "https://v/1", alt: ["e2"] });
  assert.deepEqual(plan.fichas.e2, { n: "Prensa", reg: "srp" });
});

test("generarPlan: el resultado pasa validarPlan y hace ida y vuelta con aEnlace/deEnlace", async () => {
  const b = borradorCon([{ id: "e1", series: 3, reps: "10", des: 90 }, { id: "e5", desc: "1 min" }], { pesos: { e1: { kg: 20, rev: 1 } }, nota: "Ánimo" });
  const plan = generarPlan(b, conBase(fichasEditor()), "2026-11-20");
  validarPlan(plan);
  assert.deepEqual(await deEnlace(await aEnlace(plan)), planParaEnviar(plan));
});

test("generarPlan: no muta el editor ni el borrador", () => {
  const e = fichasEditor(), b = borradorCon([{ id: "e1" }], { pesos: { e1: { kg: 20, rev: 1 }, e6: { kg: 1, rev: 1 } } });
  const ce = structuredClone(e), cb = structuredClone(b);
  generarPlan(b, conBase(e), "2026-11-20");
  assert.deepEqual(e, ce);
  assert.deepEqual(b, cb);
});

test("generarPlan: sin nombre (vacío o espacios) genera el plan y conserva ese cli (Libre)", () => {
  for (const cli of ["", "   "]) {
    const plan = generarPlan(borradorCon([{ id: "e1" }], { cli }), conBase(fichasEditor()), "2026-11-20");
    assert.equal(plan.cli, cli, JSON.stringify(cli));
  }
});

test("generarPlan: los campos que no son del formato no llegan al plan, en ningún nivel", () => {
  const interno = "x";
  const b = borradorCon([], {
    interno, pautas: [{ t: "Ritmo", x: "Lento", interno }], pesos: { e1: { kg: 20, rev: 1, interno } },
    dias: [{ n: "Día 1", interno, bloques: [{ n: "Principal", interno, ej: [{ id: "e1", interno }] }] }],
  });
  const plan = generarPlan(b, conBase(fichasEditor()), FECHA);
  assert.equal("interno" in plan, false, "plan");
  assert.equal("interno" in plan.pautas[0], false, "pauta");
  assert.equal("interno" in plan.pesos.e1, false, "peso");
  assert.equal("interno" in plan.dias[0], false, "día");
  assert.equal("interno" in plan.dias[0].bloques[0], false, "bloque");
  assert.equal("interno" in plan.dias[0].bloques[0].ej[0], false, "ejercicio");
});

test("generarPlan: un borrador con todos los campos del formato sale entero", () => {
  const borrador = {
    v: 1, id: "c1", cli: "Ana García", nom: "Ana", ape: "García", rev: 2, revisar: "2026-12-20", nota: "Ánimo",
    pautas: [{ t: "Ritmo", x: "Lento" }],
    pesos: { e1: { kg: 20, rev: 2 } },
    notas: { e1: "General" },
    dias: [{ n: "Lunes", bloques: [{ n: "Principal", elegir: true, ej: [
      { id: "e1", series: 3, reps: "10", desc: "8 min", des: 90, esf: 7, nota: "Despacio" },
    ] }] }],
  };
  assert.deepEqual(generarPlan(borrador, conBase(fichasEditor()), FECHA), {
    v: 1, id: "c1", cli: "Ana García", nom: "Ana", ape: "García", rev: 2, revisar: "2026-12-20", nota: "Ánimo",
    fecha: FECHA,
    pautas: [{ t: "Ritmo", x: "Lento" }],
    fichas: {
      e1: { n: "Sentadilla", reg: "srp", nota: "Espalda recta", vid: "https://v/1", alt: ["e2"] },
      e2: { n: "Prensa", reg: "srp" },
    },
    pesos: { e1: { kg: 20, rev: 2 } },
    notas: { e1: "General" },
    dias: [{ n: "Lunes", bloques: [{ n: "Principal", elegir: true, ej: [
      { id: "e1", series: 3, reps: "10", desc: "8 min", des: 90, esf: 7, nota: "Despacio" },
    ] }] }],
  });
});

test("generarPlan: los opcionales que no están en el borrador no crean clave en el plan", () => {
  const plan = generarPlan(borradorCon([{ id: "e5" }]), conBase(fichasEditor()), FECHA);
  assert.deepEqual(plan, {
    v: 1, id: "c1", nom: "María", cli: "María", rev: 1,
    fecha: FECHA, pautas: [], fichas: { e5: { n: "Plancha", reg: "t" } }, pesos: {},
    dias: [{ n: "Día 1", bloques: [{ n: "Principal", ej: [{ id: "e5" }] }] }],
  });
});

test("generarPlan: sin ejercicios (sin días, o solo bloques vacíos) → ErrorPlan", () => {
  assert.throws(() => generarPlan(borradorVacio(), conBase(fichasEditor()), "2026-11-20"), ErrorPlan);
  assert.throws(() => generarPlan(borradorCon([]), conBase(fichasEditor()), "2026-11-20"), ErrorPlan);
});

test("generarPlan: id que no está en la biblioteca → ErrorPlan que lo nombra", () => {
  assert.throws(() => generarPlan(borradorCon([{ id: "e1" }, { id: "zz9" }]), conBase(fichasEditor()), "2026-11-20"), err => err instanceof ErrorPlan && err.message.includes("zz9"));
  assert.throws(() => generarPlan(borradorCon([{ id: "constructor" }]), conBase(fichasEditor()), "2026-11-20"), ErrorPlan);
});

test("generarPlan: quita las pautas en blanco y deja las que tienen título o texto", () => {
  const pautas = [{ t: "", x: "" }, { t: " ", x: "  " }, { t: "Ritmo", x: "" }, { t: "", x: "Respira" }];
  const plan = generarPlan(borradorCon([{ id: "e1" }], { pautas }), conBase(fichasEditor()), "2026-11-20");
  assert.deepEqual(plan.pautas, [{ t: "Ritmo", x: "" }, { t: "", x: "Respira" }]);
});

test("generarPlan: quita los días sin ejercicios y nombra «Día N» a los que no tienen nombre", () => {
  const b = borradorCon([], { dias: [
    { n: "  ", bloques: [{ n: "Fuerza", ej: [{ id: "e1" }] }] },
    { n: "Vacío", bloques: [{ n: "Core", ej: [] }] },
    { n: "Viernes", bloques: [{ n: "Fuerza", ej: [{ id: "e1" }] }] },
  ] });
  assert.deepEqual(generarPlan(b, conBase(fichasEditor()), "2026-11-20").dias.map(d => d.n), ["Día 1", "Viernes"]);
});

test("generarPlan: una alternativa sin nombre no viaja", () => {
  const e = fichasEditor();
  const [id] = Object.keys(e).filter(k => e[k].alt?.length);
  const alt = e[id].alt[0];
  e[alt] = { ...e[alt], n: " " };
  const plan = generarPlan(borradorCon([{ id }]), conBase(e), "2026-11-20");
  assert.ok(!plan.fichas[alt]);
  assert.ok(!(plan.fichas[id].alt ?? []).includes(alt));
});

test("generarPlan: ejercicio sin nombre (vacío o espacios) → ErrorPlan", () => {
  const e = fichasEditor();
  e.e1 = { ...e.e1, n: "  " };
  assert.throws(() => generarPlan(borradorCon([{ id: "e1" }]), conBase(e), "2026-11-20"), err => err instanceof ErrorPlan && /sin nombre/.test(err.message));
});

test("generarPlan: fuera de topes (11 series) → ErrorPlan con el motivo", () => {
  assert.throws(() => generarPlan(borradorCon([{ id: "e1", series: 11 }]), conBase(fichasEditor()), "2026-11-20"), err => err instanceof ErrorPlan && /más de 10 series/.test(err.message));
  generarPlan(borradorCon([{ id: "e1", series: 10 }]), conBase(fichasEditor()), "2026-11-20");   // en el tope, bien
});

test("generarPlan: reps o desc con más de 9 cifras seguidas → ErrorPlan con el día y el ejercicio", () => {
  for (const extra of [{ reps: "1234567890" }, { desc: "1234567890 min" }]) {
    assert.throws(() => generarPlan(borradorCon([{ id: "e1", ...extra }]), conBase(fichasEditor()), FECHA),
      err => err instanceof ErrorPlan && ["Día 1", "Sentadilla", "más de 9 cifras seguidas"].every(t => err.message.includes(t)),
      JSON.stringify(extra));
  }
  generarPlan(borradorCon([{ id: "e1", reps: "123456789", desc: "123456789 min" }]), conBase(fichasEditor()), FECHA);   // con 9, bien
});

test("generarPlan: el plan conserva nom y ape del borrador", () => {
  const p = generarPlan(borradorCon([{ id: "e1" }], { nom: "Ana", ape: "García", cli: "Ana García" }), conBase(fichasEditor()), "2026-11-20");
  assert.equal(p.nom, "Ana");
  assert.equal(p.ape, "García");
  assert.equal(p.cli, "Ana García");
});

test("generarPlan: conserva notas solo de ejercicios que van en los días y con texto; sin ninguna → sin la clave", () => {
  assert.deepEqual(conNotas({ e1: "General", e2: "No va", e5: "  " }).notas, { e1: "General" });
  assert.equal("notas" in conNotas({ e2: "No va", e1: " " }), false);
  assert.equal("notas" in generarPlan(borradorCon([{ id: "e1" }]), conBase(fichasEditor()), "2026-11-20"), false);
});

test("generarPlan: no toca las ej.nota específicas", () => {
  const p = conNotas({ e1: "G" }, [{ id: "e1", nota: "Específica" }]);
  assert.equal(p.dias[0].bloques[0].ej[0].nota, "Específica");
});

test("generarPlan: nota general de 281 → ErrorPlan", () => {
  assert.throws(() => conNotas({ e1: "a".repeat(TOPES.nota + 1) }), ErrorPlan);
});

test("generarPlan: un id de base vale aunque la biblioteca del editor no tenga nada de él", () => {
  const plan = generarPlan(borradorCon([{ id: "b1", series: 3 }]), conBase(fichasEditor()), FECHA);
  assert.deepEqual(plan.fichas.b1, { n: base("b1").n, reg: base("b1").reg });
});

test("generarPlan: una ficha de base lleva nombre cambiado, nota, vídeo y alt, nunca zona, base, oculta ni archivada", () => {
  const ed = { ...fichasEditor(),
    b1: { n: "Mi press", nota: "Ojo", vid: "https://v/9", alt: ["b2", "e4"], zona: 3, reg: "t", def: { series: 5 } } };
  const f = generarPlan(borradorCon([{ id: "b1" }]), conBase(ed), FECHA).fichas;
  assert.deepEqual(f.b1, { n: "Mi press", reg: base("b1").reg, nota: "Ojo", vid: "https://v/9", alt: ["b2", "e4"] });
  assert.deepEqual(f.b2, { n: base("b2").n, reg: base("b2").reg });
  for (const k of ["zona", "base", "oculta", "archivada"]) assert.equal(k in f.b1, false);
});

test("generarPlan: una de base oculta puesta en un día se genera; como alternativa no viaja", () => {
  const ed = { ...fichasEditor(), b1: { oculta: true }, b3: { oculta: true }, b2: { alt: ["b3"] } };
  const plan = generarPlan(borradorCon([{ id: "b1" }, { id: "b2" }]), conBase(ed), FECHA);
  assert.deepEqual(plan.fichas.b1, { n: base("b1").n, reg: base("b1").reg });
  assert.equal("b3" in plan.fichas, false);
  assert.equal("alt" in plan.fichas.b2, false);
});

test("generarPlan: un id de base que no existe → ErrorPlan", () => {
  assert.throws(() => generarPlan(borradorCon([{ id: "b9999" }]), conBase(fichasEditor()), FECHA), ErrorPlan);
});
