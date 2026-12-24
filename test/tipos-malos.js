// Tipos y topes para los tests de las lecturas de datos de fuera (enlace, archivos, copias). Datos inventados.
// Cada caso es [nombre, lo pone (muta, sobre algo válido)].

// JSON.stringify escribe null por Infinity: INF en los datos sale como 1e999, que al leerlo es Infinity.
export const INF = "__INF__";
export const conInf = texto => texto.replaceAll(`"${INF}"`, "1e999");

// ---------- Plan (enlace, .plan, plan de una copia, enviado y planes del editor) ----------

const bloque = p => p.dias[0].bloques[0];
const ej = p => bloque(p).ej[0];
const ficha = p => p.fichas.f1;

// Los campos de un ejercicio que son texto, igual en planes y borradores.
const TEXTOS_EJ = ["reps", "desc", "nota"].flatMap(k => [
  [`${k} que es un número`, p => { ej(p)[k] = 10; }],
  [`${k} que es un objeto`, p => { ej(p)[k] = { a: 1 }; }],
  [`${k} que es una lista`, p => { ej(p)[k] = ["10"]; }],
]);

export const PLAN_MALOS = [
  ["bloque sin n", p => { delete bloque(p).n; }],
  ["n de un bloque que no es texto", p => { bloque(p).n = 5; }],
  ...TEXTOS_EJ,
  ["series enorme", p => { ej(p).series = 1e12; }],
  ["series de más de 100", p => { ej(p).series = 101; }],
  ["series con decimales", p => { ej(p).series = 2.5; }],
  ["series escrita como texto", p => { ej(p).series = "3"; }],
  ["esf escrito como texto", p => { ej(p).esf = "7"; }],
  ["esf infinito", p => { ej(p).esf = INF; }],
  ["nota del plan que no es texto", p => { p.nota = 5; }],
  ["nota de una ficha que no es texto", p => { ficha(p).nota = 5; }],
  ["vid de una ficha que no es texto", p => { ficha(p).vid = { url: "x" }; }],
  ["reg de una ficha desconocido", p => { ficha(p).reg = "reps"; }],
  ["ficha propia sin reg", p => { delete ficha(p).reg; }],
];

// Números de 10 o más cifras: el enlace, el .plan y la copia del móvil los rechazan; en un plan ya generado (planes del
// editor y enviado) se aceptan, porque los pudo generar una versión anterior y no pueden invalidar la copia entera.
export const PLAN_NUMERO_LARGO = [
  ["reps con un número de 10 cifras", p => { ej(p).reps = "1234567890"; }],
  ["desc con un número de 10 cifras", p => { ej(p).desc = "1234567890 min"; }],
  ["reps con un número de 400 cifras", p => { ej(p).reps = "9".repeat(400); }],
  ["desc con un número de 400 cifras", p => { ej(p).desc = `${"9".repeat(400)} min`; }],
];

// Solo los planes del editor (y el enviado de Libre) llevan nombre por partes y notas generales.
export const PLAN_EDITOR_MALOS = [
  ["nom que no es texto", p => { p.nom = 5; }],
  ["ape que no es texto", p => { p.ape = ["Ruiz"]; }],
  ["un valor de notas que no es texto", p => { p.notas = { f1: 5 }; }],
];

export const PLAN_BUENOS = [
  ...[-1, 0, 12, 100].map(n => [`series ${n}`, p => { ej(p).series = n; }]),
  ["campos opcionales de un ejercicio en null", p => { Object.assign(ej(p), { series: null, reps: null, desc: null, esf: null, nota: null }); }],
  ["campos opcionales de un ejercicio ausentes", p => { bloque(p).ej[0] = { id: ej(p).id }; }],
  ["reps de 9 cifras", p => { ej(p).reps = "123456789"; }],
  ["reps 150", p => { ej(p).reps = "150"; }],
  ["reps de texto largo sin números largos", p => { ej(p).reps = "las que salgan sin perder la técnica, 8 a 12; ".repeat(50); }],
  ["desc «8-12 min»", p => { ej(p).desc = "8-12 min"; }],
  ["nota del plan y nota y vid de una ficha en null", p => { p.nota = null; Object.assign(ficha(p), { nota: null, vid: null }); }],
];

export const PLAN_EDITOR_BUENOS = [
  ["nom, ape y notas en null", p => { Object.assign(p, { nom: null, ape: null, notas: null }); }],
];

// ---------- Borrador (copia personal y copia del editor) ----------

export const borradorEjemplo = () => ({ id: "abc123def456", cli: "Ana", rev: 3, pautas: [], pesos: {},
  dias: [{ n: "Día 1", bloques: [{ n: "Fuerza", ej: [{ id: "b1", series: 3, reps: "10", esf: 7 }] }] }] });

export const BORRADOR_MALOS = [
  ["n de un bloque que no es texto", b => { bloque(b).n = 5; }],
  ["n de un día que no es texto", b => { b.dias[0].n = 5; }],
  ...TEXTOS_EJ,
  ["series escrita como texto", b => { ej(b).series = "3"; }],
  ["esf escrito como texto", b => { ej(b).esf = "7"; }],
  ["series infinitas", b => { ej(b).series = INF; }],
  ["esf infinito", b => { ej(b).esf = INF; }],
  ["des que es texto", b => { ej(b).des = "60"; }],
  ["des que es un objeto", b => { ej(b).des = {}; }],
  ["des infinito", b => { ej(b).des = INF; }],
  ...[["vacía", {}], ["null", null], ["número", 5], ["con t que no es texto", { t: {}, x: "a" }], ["sin x", { t: "a" }]]
    .map(([n, p]) => [`una pauta ${n}`, b => { b.pautas = [p]; }]),
  ...[["null", null], ["que es un número", 5], ["con kg texto", { kg: "5", rev: 3 }], ["con kg objeto", { kg: {}, rev: 3 }],
    ["con kg infinito", { kg: INF, rev: 3 }], ["sin kg", { rev: 3 }]]
    .map(([n, p]) => [`un peso ${n}`, b => { b.pesos.b1 = p; }]),
];

// Sin tope: el campo del editor de PC guarda cualquier entero (también una errata).
export const BORRADOR_BUENOS = [
  ...[-1, 0, 12, 100, 333, 1e12].map(n => [`series ${n}`, b => { ej(b).series = n; }]),
  ["esf 333", b => { ej(b).esf = 333; }],
  ["bloque y día sin n", b => { delete bloque(b).n; delete b.dias[0].n; }],
  ["n de bloque y de día en null", b => { bloque(b).n = null; b.dias[0].n = null; }],
  ["campos opcionales de un ejercicio en null", b => { Object.assign(ej(b), { series: null, reps: null, desc: null, esf: null, nota: null }); }],
  ...[-5, 0, 60, null].map(n => [`des ${n}`, b => { ej(b).des = n; }]),
  ["una pauta vacía de texto", b => { b.pautas = [{ t: "", x: "" }]; }],
  ["una pauta con t y x", b => { b.pautas = [{ t: "Ritmo", x: "3-1" }]; }],
  ...[12.5, -2.5].map(kg => [`un peso de ${kg} kg`, b => { b.pesos.b1 = { kg, rev: 3 }; }]),
  // Sin tope de cifras: una errata no puede invalidar la copia.
  ["reps de 10 cifras", b => { ej(b).reps = "1234567890"; }],
];

// ---------- Ficha de la biblioteca (copia personal y copia del editor) ----------
// Lo que se añade a una ficha, propia o de base.

export const FICHA_MALAS = [
  ["nota que no es texto", { nota: 5 }],
  ["vid que no es texto", { vid: { url: "x" } }],
  ["alt que es texto", { alt: "b2" }],
  ["alt que es un objeto", { alt: { a: "b2" } }],
  ["def que no es un objeto", { def: 5 }],
  ["def que es una lista", { def: [] }],
  ["def con series como texto", { def: { series: "3" } }],
  ["def con reps número", { def: { reps: 10 } }],
  ["def con desc número", { def: { desc: 30 } }],
  ["def con esf como texto", { def: { esf: "7" } }],
  ["def con des texto", { def: { des: "60" } }],
  ["def con des objeto", { def: { des: {} } }],
  ["def con des infinito", { def: { des: INF } }],
  ["def con series infinitas", { def: { series: INF } }],
  ["def con esf infinito", { def: { esf: INF } }],
];

export const FICHA_BUENAS = [
  ["campos opcionales en null", { nota: null, vid: null, alt: null, def: null }],
  ["def vacío", { def: {} }],
  ["def con sus campos en null", { def: { series: null, reps: null, desc: null, esf: null } }],
  ["def con series sin tope", { def: { series: 333, reps: "10", desc: "8 min", esf: -1 } }],
  ...[60, -5, null].map(des => [`def con des ${des}`, { def: { des } }]),
];

// ---------- Estado (copia del móvil) e historial del móvil (copia personal) ----------
// Sobre un estado con un registro (el movil de la copia personal lleva registros y nombres, pero no pesos).

const reg = e => e.registros[0];
const conValor = (campo, poner, valores) => valores.map(([n, v]) => [`${campo} ${n}`, e => poner(e, v)]);
const NO_NUMEROS = [["que es texto", "x"], ["que es un objeto", { a: 1 }], ["infinito", INF]];
const NO_TEXTOS = [["que es un objeto", { a: 1 }], ["que es un número", 5]];

export const ESTADO_MALOS = [
  ...conValor("pesos: un valor", (e, v) => { e.pesos = { f1: v }; }, NO_NUMEROS),
  ...conValor("nombres: un valor", (e, v) => { e.nombres = { f9: v }; }, NO_TEXTOS),
  ...["nota", "dia"].flatMap(k => conValor(`registro: ${k}`, (e, v) => { reg(e)[k] = v; }, NO_TEXTOS)),
  ...[101, 1e5, 1e12].map(n => [`registro: tot ${n}`, e => { reg(e).tot = n; }]),
  ...["1970-01-01", "1999-12-31", "0001-01-01"].map(f => [`registro: fecha ${f}`, e => { reg(e).fecha = f; }]),
];

export const ESTADO_BUENOS = [
  ...[null, -5, 12.5].map(v => [`pesos: un valor ${v}`, e => { e.pesos = { f1: v }; }]),
  ["nombres ausente", e => { delete e.nombres; }],
  ...[null, 5].map(v => [`nombres ${v}`, e => { e.nombres = v; }]),
  ["registro: nota y dia en null", e => { Object.assign(reg(e), { nota: null, dia: null }); }],
  ...[1, 10, 100].map(n => [`registro: tot ${n}`, e => { reg(e).tot = n; }]),
  ...["2000-01-01", "2026-12-10"].map(f => [`registro: fecha ${f}`, e => { reg(e).fecha = f; }]),
];
