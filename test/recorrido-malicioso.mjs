// Recorre pantallas con datos maliciosos en Chrome (navegador.mjs) y dice qué falla: lo que comparten los recorridos de
// cada rama. No arregla ni decide nada: saca la lista.
// Un caso: { nombre, url, semilla?, pantalla?, pasos, control?, imposible?, texto?, reabre? }.
//   control: datos buenos; no puede fallar ni rechazarse (si no, el recorrido no prueba nada).
//   imposible: ningún programa nuestro lo genera, así que rechazarlo al leer está bien. Sin él, un rechazo es un fallo.
//   texto: lleva TEXTO, que tiene que verse en alguna pantalla.
//   reabre: { semilla, pasos }: lo que deja guardado, para volver a abrir la página (si no se rechazó al leer).
//   rechazo: expresiones de más con lo que se ve cuando este caso se rechaza (no en los demás).
import { abrirNavegador } from "./navegador.mjs";
import { INF, conInf } from "./tipos-malos.js";

const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/140 Safari/537.36";

// Sale de un texto y de un atributo con comillas dobles o simples, y pone elementos y atributos que se reconocen.
export const TEXTO = `m4lo"><x-malo data-malo>m</x-malo><img data-malo src=x onerror="__malo=1">' data-malo='1`;
export const URL_MALA = "javascript:__malo=1//";
export { INF };
export const aTexto = o => conInf(JSON.stringify(o));

// Va a la página como texto, tras cada paso: apunta en __p.fuera lo que está mal en ese momento.
async function mirar(donde, p) {
  const mal = x => { if (!p.fuera.some(y => y.startsWith(`MAL ${x} ·`))) p.fuera.push(`MAL ${x} · ${donde}`); };
  const todos = [...document.querySelectorAll("*")];
  if (todos.length > 20000) mal(`más de 20.000 elementos`);
  if (document.querySelector("x-malo, [data-malo]")) mal("HTML inyectado");
  if (window.__malo) mal("código ejecutado");
  if (document.querySelector('[href^="javascript:" i], [src^="javascript:" i]')) mal("enlace javascript:");
  const campos = todos.filter(e => e.matches("input:not([type=file]), textarea, select")).map(e => e.value);
  const atributos = todos.flatMap(e => ["aria-label", "title", "placeholder", "alt", "style"].map(k => e.getAttribute(k))).filter(Boolean);
  // Los nodos de texto, y no innerText, que da en mayúsculas lo que el CSS pone en mayúsculas («NAN»).
  const nodos = todos.filter(e => !e.matches("script, style, head, head *")).map(e => [...e.childNodes].filter(x => x.nodeType === 3).map(x => x.data).join("")).filter(Boolean);
  const partes = [["texto", nodos],["campo", campos], ["atributo", atributos]];
  // El editor de Libre no enseña el rechazo de un enlace en la página: lo pone en su campo.
  if (document.querySelector("#l-enlace")?.validationMessage) p.fuera.push("RECHAZADO");
  for (const [que, lista] of partes) for (const t of lista) {
    const m = /\[object \w+\]|\bNaN\b|Infinity|Invalid Date|\bundefined\b|\bnull\b|\bfunction\b|\[native code\]/.exec(t);
    if (m) mal(`${m[0]} en ${que}: «${t.trim().slice(Math.max(0, m.index - 25), m.index + 35)}»`);
    if (t.includes("m4lo") && !p.fuera.includes("VISTO")) p.fuera.push("VISTO");
  }
}

const RECHAZO = /Este enlace está incompleto|No se ha podido abrir el archivo|No se puede abrir|Este plan es más nuevo/;
// Que el detector ve lo que tiene que ver: una página estropeada a propósito.
const estropear = `{ const d = document.createElement("div"); d.innerHTML = '<x-malo>m</x-malo><p>NaN</p><a href="javascript:1">Infinity kg</a><img src="/x" onerror="__malo=1"><input value="[object Object]"><b title="undefined">b</b>';
  document.querySelector("#app, #ed").append(d); setTimeout(() => { throw new Error("a propósito"); }); console.error("consola"); }`;
const DEL_DETECTOR = ["HTML inyectado", "NaN en texto", "enlace javascript:", "Infinity en texto", "[object Object] en campo", "undefined en atributo",
  "CSP: script-src", "a propósito", "console.error: consola"];

const corto = paso => (typeof paso === "string" ? paso.replace(/^#(app|ed) |^#capa:not\(\[hidden\]\) /, "") : paso.archivo ? "abrir el archivo" : JSON.stringify(paso).slice(0, 60));
const aEstado = c => ({ ua: UA, semilla: {}, enLinea: true, corto: null, ...c,
  pasos: [{ mirar: "al abrir" }, ...c.pasos.flatMap(x => [x, { mirar: corto(x) }])] });

function juzgar(c, r, rechazo) {
  const f = r.fotos.at(-1);
  const fuera = f?.fuera.split("\n") ?? [];
  const rechazado = !!f && (fuera.includes("RECHAZADO") || [RECHAZO, ...rechazo, ...(c.rechazo ?? [])].some(x => x.test([f.app, f.hoja, f.aviso].join(" "))));
  const mal = [...fuera.filter(x => x.startsWith("MAL ")).map(x => x.slice(4)), ...new Set((f?.errores ?? "").split("\n").filter(Boolean))];
  // Tras un rechazo, que no estén las pantallas siguientes es lo normal.
  if (r.fallo && !rechazado && !mal.includes(r.fallo) && r.fallo !== f?.errores) mal.push(`no llega: ${r.fallo}`);
  if (rechazado && !c.imposible) mal.push("rechazado al leer");
  if (!rechazado && c.texto && !fuera.includes("VISTO")) mal.push("el texto malicioso no sale en ninguna pantalla");
  return { rechazado, mal };
}

// Corre los casos, escribe la lista y devuelve si el recorrido vale (controles y detector bien): los fallos que
// encuentra son el resultado, no lo invalidan.
// rechazo: expresiones con lo que esa rama enseña al rechazar un dato, además de RECHAZO.
// deDonde: ver deCarpeta. solo: texto que lleva el nombre de los casos. pasos y retener: ver abrirNavegador.
export async function recorrerMaliciosos(casos, { deDonde, hoy, solo = "", parte = "", pasos = {}, retener, rechazo = [] }) {
  // parte: "2/3", el segundo de tres trozos. Los controles van en todos.
  const [cual, de] = (parte || "1/1").split("/").map(Number);
  const lista = casos.filter(c => c.nombre.includes(solo)).filter((c, i) => c.control || i % de === cual - 1);
  if (!lista.length) throw new Error(`Ningún caso lleva «${solo}» en el nombre.`);
  if (new Set(casos.map(c => c.nombre)).size < casos.length) throw new Error("Hay dos casos con el mismo nombre.");
  // Tres pestañas de un solo Chrome de prioridad baja, como el comparador. Nunca dos recorridos a la vez.
  const nav = await abrirNavegador({ hoy, contextos: 3, pasos: { ...pasos, mirar }, retener, limite: 10000 });
  try {
    const detector = { ...lista[0], nombre: "detector", pasos: [{ js: estropear }] };
    const visto = juzgar(detector, (await nav.recorrerTodos([aEstado(detector)], deDonde)).get("detector"), rechazo).mal.join("\n");
    const ciego = DEL_DETECTOR.filter(x => !visto.includes(x));

    const res = await nav.recorrerTodos(lista.map(aEstado), deDonde);
    const juicios = new Map(lista.map(c => [c, juzgar(c, res.get(c.nombre), rechazo)]));
    const otraVez = lista.filter(c => c.reabre && !juicios.get(c).rechazado)
      .map(c => ({ ...c, ...c.reabre, nombre: `${c.nombre} · al volver a abrir`, reabre: undefined }));
    const res2 = await nav.recorrerTodos(otraVez.map(aEstado), deDonde);
    for (const c of otraVez) juicios.set(c, juzgar(c, res2.get(c.nombre), rechazo));

    const todos = [...juicios], conMal = todos.filter(([c, j]) => !c.control && j.mal.length);
    const controles = todos.filter(([c]) => c.control), rotos = controles.filter(([, j]) => j.mal.length);
    const pinta = ([c, j]) => `${c.nombre}\n${j.mal.map(x => `    ${x}`).join("\n")}`;
    console.log(`${todos.length} recorridos: ${todos.filter(([, j]) => j.rechazado).length} rechazados al leer, ${conMal.length} con fallos.`);
    if (conMal.length) console.log(`\nFALLOS\n${conMal.map(pinta).join("\n")}`);
    if (rotos.length) console.log(`\nCONTROLES ROTOS (el recorrido no vale)\n${rotos.map(pinta).join("\n")}`);
    if (ciego.length) console.log(`\nEL DETECTOR NO VE: ${ciego.join(", ")}\nVe:\n${visto}`);
    return { vale: !rotos.length && !ciego.length, fallos: conMal.length };
  } finally { await nav.cerrar(); }
}
