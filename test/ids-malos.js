// Ids para los tests de las lecturas de datos de fuera (enlace, archivos, copias). Datos inventados.
export const ID_MALO = 'x"]<img>';
export const OTROS_MALOS = ["", "__proto__", "constructor", "prototype", "a b", "día", "abc\n", "toString", "valueOf", "hasOwnProperty"];
export const ID_LARGO = "Az09_-".repeat(100);

// Con clave calculada, «__proto__» queda como clave propia (no cambia el prototipo).
export const conFicha = (p, id) => { p.fichas = { ...p.fichas, [id]: { n: "X", reg: "srp" } }; };

// [sitio, pone el id en ese sitio de un plan (lo muta, dejándolo válido)].
export const SITIOS_PLAN = [
  ["id del plan", (p, id) => { p.id = id; }],
  ["clave de fichas", conFicha],
  ["alt de una ficha", (p, id) => { conFicha(p, id); p.fichas.f1.alt = [id]; }],
  ["clave de pesos", (p, id) => { conFicha(p, id); p.pesos = { ...p.pesos, [id]: { kg: 5, rev: 1 } }; }],
  ["clave de notas", (p, id) => { p.notas = { [id]: "Nota" }; }],
  ["ej de un bloque", (p, id) => { conFicha(p, id); p.dias[0].bloques[0].ej.push({ id }); }],
];
