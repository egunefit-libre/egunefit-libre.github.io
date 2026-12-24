// Detector de las reglas de seguridad del HTML. Lee los archivos como texto; lo usan los dos seguridad-html.test.js.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Archivos de una carpeta (URL), sin vendor/, con ruta relativa y barras «/».
export function archivos(carpeta) {
  const raiz = fileURLToPath(carpeta);
  return fs.readdirSync(raiz, { recursive: true, withFileTypes: true })
    .filter(d => d.isFile())
    .map(d => path.relative(raiz, path.join(d.parentPath, d.name)).replaceAll("\\", "/"))
    .filter(f => !f.split("/").includes("vendor"));
}
export const leer = (carpeta, f) => fs.readFileSync(new URL(f, carpeta), "utf8");

// Cambia los comentarios por espacios (conserva las líneas). Salta textos, plantillas y regex para no
// confundir un «//» de dentro con un comentario.
export function sinComentarios(js) {
  const trozos = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`|\/(?![/*])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\[\n])+\/|[{}]/y;
  const enPlantilla = /(?:\\[\s\S]|\$(?!\{)|[^`\\$])*(`|\$\{)?/y;
  const llaves = []; // true: la llave abrió un ${ de plantilla
  let sale = "", i = 0;
  const plantilla = () => {
    enPlantilla.lastIndex = i;
    const m = enPlantilla.exec(js);
    if (m[1] === "${") llaves.push(true);
    sale += m[0];
    i += m[0].length;
  };
  while (i < js.length) {
    trozos.lastIndex = i;
    let t = trozos.exec(js)?.[0];
    // Una «/» es regex solo donde puede empezar un valor; si no, es una división.
    if (t?.[0] === "/" && t[1] !== "/" && t[1] !== "*"
      && !/(?:^|[(,=:[!&|?{};+\-*%<>~^]|\b(?:return|typeof|case|of|in|yield|await))\s*$/.test(sale)) t = undefined;
    if (t === undefined) { sale += js[i++]; continue; }
    i += t.length;
    if (t.startsWith("//") || t.startsWith("/*")) { sale += t.replace(/[^\n]/g, " "); continue; }
    sale += t;
    if (t === "`") plantilla();
    else if (t === "{") llaves.push(false);
    else if (t === "}" && llaves.pop()) plantilla();
  }
  return sale;
}

const linea = (texto, i) => texto.slice(0, i).split("\n").length;
const buscar = (texto, re) => [...texto.matchAll(re)].map(m => ({ i: m.index, m }));

const ESCRIBE = [
  // .innerHTML =, += , ??= …, y ["innerHTML"] =. «==» y «===» son lecturas.
  /(?:\.\s*|\[\s*["'`])(?:inner|outer)HTML(?:["'`]\s*\])?\s*(?:\*\*|<<|>>>?|&&|\|\||\?\?|[+\-*/%&|^])?=(?!=)/g,
  /\b(?:insertAdjacentHTML|createContextualFragment|setHTMLUnsafe|srcdoc|DOMParser)\b/g,
  /\bdocument\s*(?:\??\.\s*|\[\s*["'`])write(?:ln)?\b/g,
];

// Regla 1: líneas que escriben HTML.
export function escriturasHtml(js) {
  const limpio = sinComentarios(js);
  return ESCRIBE.flatMap(re => buscar(limpio, re))
    .map(({ i, m }) => `${linea(limpio, i)}: ${m[0].replace(/\s+/g, " ")}`);
}

const ES_HTML_JS = /(?:^|\/)html\.js(?:[?#].*)?$/;
const nombraConfiar = lista => /(?:\{|,)\s*["']?confiar\b/.test(lista);

// Regla 2: usos de confiar. esQr: qr.js puede importarlo, pero tampoco reexportarlo.
export function usosDeConfiar(js, esQr = false) {
  const limpio = sinComentarios(js);
  const malos = [
    ...buscar(limpio, /\bimport\b(?!\s*["'(.])([^;]*?)\bfrom\s*["']([^"']*)["']/g)
      .filter(({ m }) => !esQr && ES_HTML_JS.test(m[2]) && (m[1].includes("*") || nombraConfiar(m[1]))),
    ...buscar(limpio, /\bimport\s*\(\s*["'`]([^"'`]*)["'`]/g).filter(({ m }) => ES_HTML_JS.test(m[1])),
    ...buscar(limpio, /\bexport\s*(\*[^;]*?|\{[^}]*\})\s*from\s*["']([^"']*)["']/g)
      .filter(({ m }) => ES_HTML_JS.test(m[2]) && (m[1].startsWith("*") || nombraConfiar(m[1]))),
    ...buscar(limpio, /\bexport\s*(\{[^}]*\})(?!\s*from\b)/g).filter(({ m }) => /\bconfiar\b/.test(m[1])),
  ];
  return malos.map(({ i, m }) => `${linea(limpio, i)}: ${m[0].replace(/\s+/g, " ")}`);
}

// Regla 3: fallos de una página (CSP, scripts en línea y atributos on*).
export function fallosPagina(pagina) {
  const html = pagina.replace(/<!--[\s\S]*?-->/g, c => c.replace(/[^\n]/g, " "));
  const fallos = [], politicas = [];
  for (const { i, m } of buscar(html, /<([a-z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/gi)) {
    const etiqueta = m[1].toLowerCase();
    const atributos = new Map([...m[2].matchAll(/([^\s"'=/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?/g)]
      .map(a => [a[1].toLowerCase(), a[2] ?? a[3] ?? a[4] ?? ""]));
    for (const a of atributos.keys()) if (a.startsWith("on")) fallos.push(`${linea(html, i)}: atributo ${a}`);
    if (etiqueta === "script" && !atributos.get("src")) fallos.push(`${linea(html, i)}: <script> en línea`);
    if (etiqueta === "meta" && atributos.get("http-equiv")?.toLowerCase() === "content-security-policy")
      politicas.push({ n: linea(html, i), texto: (atributos.get("content") ?? "").toLowerCase() });
  }
  if (!politicas.length) fallos.push("1: sin <meta> de Content-Security-Policy");
  for (const { n, texto } of politicas) {
    const d = new Map();
    for (const [nombre, ...valores] of texto.split(";").map(x => x.trim().split(/\s+/)))
      if (!d.has(nombre)) d.set(nombre, valores); // repetida: el navegador usa la primera
    const mal = motivo => fallos.push(`${n}: CSP ${motivo}`);
    if (!d.get("default-src")?.includes("'self'")) mal("sin default-src 'self'");
    for (const x of ["object-src", "base-uri"]) if (d.get(x)?.join(" ") !== "'none'") mal(`sin ${x} 'none'`);
    if (texto.includes("'unsafe-eval'")) mal("con 'unsafe-eval'");
    for (const x of ["default-src", "script-src", "script-src-elem", "script-src-attr"])
      if (d.get(x)?.includes("'unsafe-inline'")) mal(`con 'unsafe-inline' en ${x}`);
  }
  return fallos;
}
