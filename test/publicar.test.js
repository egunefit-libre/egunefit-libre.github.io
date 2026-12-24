// Publicar sin mezclas: la lista del service worker casa con los archivos y todas las URLs llevan el mismo ?v=.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const leer = f => fs.readFileSync(path.join(RAIZ, f), "utf8");
const archivos = patron => fs.globSync(patron, { cwd: RAIZ, exclude: ["node_modules/**"] }).map(f => f.replaceAll("\\", "/"));
const ARCHIVOS = JSON.parse(/const ARCHIVOS = (\[[^;]*\]);/.exec(leer("archivos.js"))[1]);

test("archivos.js: cada archivo de ARCHIVOS existe", () => {
  for (const a of ARCHIVOS) assert.ok(fs.existsSync(path.join(RAIZ, a.endsWith("/") ? `${a}index.html` : a)), `${a} no existe`);
});

test("archivos.js: cada archivo servible está en ARCHIVOS o fuera con motivo", () => {
  // Los del service worker no se guardan a sí mismos, la portada (index.html) no es de lo instalado y el resto no es
  // de la web.
  const fuera = new Set(["sw.js", "archivos.js", "sw-base.js", "index.html", "package.json"]);
  const sin = archivos("**/*.{js,css,html,json,webmanifest,png,svg,woff2}").filter(f => !/^(test|docs)\//.test(f) && !fuera.has(f))
    .map(f => f.replace(/\/index\.html$/, "/")).filter(f => !ARCHIVOS.includes(f));
  assert.deepEqual(sin, [], "archivos que el service worker no guarda");
  assert.ok(ARCHIVOS.includes("app/") && ARCHIVOS.includes("editor/"));
});

test("las páginas y los módulos piden sus archivos con ?v=", () => {
  const sin = [];
  for (const f of archivos("**/*.{js,html}").filter(f => !/^(test|vendor)\//.test(f))) {
    const t = leer(f);
    const urls = f.endsWith(".html")
      ? [...t.matchAll(/<(?:script|link rel="stylesheet")[^>]*?(?:src|href)="([^"]+)"/g)].map(m => m[1])
      : [...t.matchAll(/^\s*(?:import|export)\b[^;]*?from\s+"(\.[^"]+)"|\}\s*from\s+"(\.[^"]+)"/gm)].map(m => m[1] ?? m[2]);
    for (const u of urls) if (!/\?v=[\w.-]+$/.test(u)) sin.push(`${f}: ${u}`);
  }
  assert.deepEqual(sin, []);
});

test("todos los ?v= son la VERSION de app/app.js (npm run version X)", () => {
  const version = /const VERSION = "([\d.]+)"/.exec(leer("app/app.js"))[1];
  const otras = archivos("**/*.{js,mjs,html,css}").filter(f => !f.startsWith("vendor/"))
    .flatMap(f => [...leer(f).matchAll(/\.(?:m?js|css)\?v=([\w.-]+)/g)].filter(m => m[1] !== version).map(m => `${f}: ${m[1]}`));
  assert.deepEqual(otras, [], `?v= distintos de ${version}`);
});
