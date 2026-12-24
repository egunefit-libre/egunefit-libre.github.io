// Seguridad del HTML: quién escribe HTML, quién usa confiar y la CSP de cada página.
import { test } from "node:test";
import assert from "node:assert/strict";
import { archivos, leer, sinComentarios, escriturasHtml, usosDeConfiar, fallosPagina } from "./detector-html.js";

const LIBRE = new URL("../", import.meta.url);
const todos = archivos(LIBRE).filter(f => !f.startsWith("test/"));
const JS = todos.filter(f => /\.m?js$/.test(f));
const PAGINAS = todos.filter(f => f.endsWith(".html"));
const revisar = (lista, fallos) => lista.flatMap(f => fallos(leer(LIBRE, f), f).map(x => `${f}:${x}`));

test("solo comun/html.js escribe HTML", () => {
  assert.ok(JS.includes("comun/html.js"));
  assert.deepEqual(revisar(JS.filter(f => f !== "comun/html.js"), t => escriturasHtml(t)), []);
});

test("solo editor/qr.js importa confiar y nadie lo reexporta", () => {
  assert.ok(JS.length);
  assert.deepEqual(revisar(JS, (t, f) => usosDeConfiar(t, f === "editor/qr.js")), []);
});

test("cada página lleva su CSP y nada en línea", () => {
  assert.ok(PAGINAS.length);
  assert.deepEqual(revisar(PAGINAS, t => fallosPagina(t)), []);
});

test("detector: escrituras de HTML", () => {
  for (const malo of [
    "a.innerHTML = x", "a.outerHTML=x", "a.innerHTML += x", "a.innerHTML ??= x", "a.innerHTML ||= x",
    'a["innerHTML"] = x', "a[ 'outerHTML' ] += x", "a\n  .innerHTML\n  = x", "a?.b.innerHTML = x",
    'a.insertAdjacentHTML("beforeend", x)', 'a["insertAdjacentHTML"]("beforeend", x)', "document.write(x)",
    "document.writeln(x)", "r.createContextualFragment(x)", "a.setHTMLUnsafe(x)", "f.srcdoc = x",
    "new DOMParser()", 'const u = "http://a"; a.innerHTML = x', "const r = /[/*]/; a.innerHTML = x; /* */",
    "`${`//`}`; a.innerHTML = x", "`a ${ b({ c }) } //`; a.innerHTML = x", "a = b / 2; a.innerHTML = x // c",
  ]) assert.equal(escriturasHtml(malo).length, 1, malo);
  for (const bueno of [
    "if (!sug.innerHTML) f()", 'a.innerHTML == ""', 'a.innerHTML === ""', 'a.innerHTML !== ""', "const t = a.innerHTML;",
    "x = a.outerHTML", "// a.innerHTML = x", "/* document.write(x)\n DOMParser */", "a.textContent = x",
    "f(a) // usa insertAdjacentHTML",
  ]) assert.deepEqual(escriturasHtml(bueno), [], bueno);
  assert.equal(sinComentarios("a /* b\n */ c").split("\n").length, 2);
  assert.match(escriturasHtml("/*\n*/\na.innerHTML = x")[0], /^3:/);
});

test("detector: confiar", () => {
  for (const malo of [
    'import { confiar } from "../comun/html.js?v=0.5.0";', 'import {\n  html,\n  confiar as c,\n} from "./html.js";',
    'import * as h from "../libre/comun/html.js";', 'const h = await import("./html.js");',
    'export { confiar } from "./html.js";', 'export * from "./html.js";', 'export * as h from "./html.js";',
  ]) assert.equal(usosDeConfiar(malo).length, 1, malo);
  assert.equal(usosDeConfiar('export { confiar as c } from "./html.js";', true).length, 1);
  assert.equal(usosDeConfiar("export { confiar };", true).length, 1);
  assert.deepEqual(usosDeConfiar('import { confiar } from "../comun/html.js?v=0.5.0";', true), []);
  for (const bueno of [
    'import { html, pon } from "../comun/html.js?v=0.5.0";', 'export { html } from "./html.js";',
    'import * as t from "./texto.js";', '// import { confiar } from "./html.js";',
  ]) assert.deepEqual(usosDeConfiar(bueno), [], bueno);
});

test("detector: páginas", () => {
  const csp = "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'";
  const pagina = (c, resto = "") => `<meta http-equiv="Content-Security-Policy" content="${c}">${resto}`;
  assert.deepEqual(fallosPagina(pagina(csp, '<script src="a.js"></script><!-- <script>x</script> --><p data-on="1">')), []);
  for (const mala of [
    "<p>sin CSP</p>", `<!-- ${pagina(csp)} -->`,
    pagina(csp.replace("default-src 'self'", "default-src *")), pagina(csp.replace("object-src 'none'", "")),
    pagina(csp.replace("base-uri 'none'", "base-uri 'self'")), pagina(`${csp}; script-src 'unsafe-eval'`),
    pagina(`${csp}; script-src 'self' 'unsafe-inline'`),
    pagina(csp.replace("default-src 'self'", "default-src 'self' 'unsafe-inline'")),
    pagina(csp, "<script>f()</script>"), pagina(csp, '<script type="module">f()</script>'),
    pagina(csp, '<button onclick="f()">'), pagina(csp, '<img alt="a>b" src=x ONERROR=f()>'),
  ]) assert.equal(fallosPagina(mala).length, 1, mala);
});
