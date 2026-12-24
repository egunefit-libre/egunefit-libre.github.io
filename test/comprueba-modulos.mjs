// Comprobación estática aproximada de los módulos del editor (no hay typecheck): node test/comprueba-modulos.mjs
// Puede dar avisos falsos: palabras dentro de textos, nombres locales de editor/almacen.js y «ficha» en editor/movil.js.
// 1. Cada nombre importado existe como export en su módulo.
// 2. Nombres de nivel superior de los módulos usados en un archivo sin declararlos ni importarlos.
// 3. data-a / data-c pintados sin A./C./acc./cam. que los defina en ningún módulo.
// 4. Nada importa de fuera de esta carpeta.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const web = fileURLToPath(new URL("..", import.meta.url));
const ARCHIVOS = [...["editor", "nucleo", "comun"].flatMap(d => fs.readdirSync(path.join(web, d)).filter(f => f.endsWith(".js")).map(f => `${d}/${f}`)),
  "app/libre.js"];
const leer = f => fs.readFileSync(path.join(web, f), "utf8");
// Quita comentarios y el texto de las cadenas (deja el código de ${…}); conserva los saltos de línea.
function sinComentarios(t) {
  let o = "", i = 0;
  const pila = [];   // "`" dentro de una plantilla; "{" llaves de código dentro de ${…}
  const texto = c => (c === "\n" ? "\n" : " ");
  while (i < t.length) {
    const c = t[i], en = pila.at(-1);
    if (en === "`") {
      if (c === "\\") { o += "  "; i += 2; continue; }
      if (c === "`") { pila.pop(); o += c; i++; continue; }
      if (c === "$" && t[i + 1] === "{") { pila.push("${"); o += "${"; i += 2; continue; }
      o += texto(c); i++; continue;
    }
    if (c === "/" && t[i + 1] === "/") { while (i < t.length && t[i] !== "\n") { o += " "; i++; } continue; }
    if (c === "/" && t[i + 1] === "*") { const f = t.indexOf("*/", i + 2); while (i < f + 2) { o += texto(t[i]); i++; } continue; }
    if (c === '"' || c === "'") {
      o += c; i++;
      while (i < t.length && t[i] !== c && t[i] !== "\n") { if (t[i] === "\\") { o += " "; i++; } o += " "; i++; }
      o += t[i] ?? ""; i++; continue;
    }
    if (c === "`") { pila.push("`"); o += c; i++; continue; }
    if (c === "{" && pila.length) pila.push("{");
    if (c === "}" && pila.length) { const p = pila.pop(); if (p === "${") { o += c; i++; continue; } }
    o += c; i++;
  }
  return o;
}
const mods = {};
for (const f of ARCHIVOS) {
  const t = leer(f), c = t.replace(/^\s*\/\/.*$/gm, ""), s = sinComentarios(t);
  const imports = [];
  for (const m of c.matchAll(/import\s*\{([^}]*)\}\s*from\s*"([^"]+)"/g)) {
    const desde = path.posix.normalize(path.posix.join(path.posix.dirname(f), m[2].replace(/\?.*$/, "")));
    for (const s of m[1].split(",").map(x => x.trim()).filter(Boolean)) {
      const [orig, , alias] = s.split(/\s+/);
      imports.push({ orig, local: alias ?? orig, desde, linea: t.slice(0, m.index).split("\n").length });
    }
  }
  for (const m of c.matchAll(/import\s+"([^"]+)"/g)) imports.push({ desde: path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1].replace(/\?.*$/, ""))), linea: 0 });
  const decl = new Set(), exps = new Set();
  for (const l of s.split("\n")) {
    let m;
    if ((m = l.match(/^(export )?(async )?function\*? ([\w$]+)/))) { decl.add(m[3]); if (m[1]) exps.add(m[3]); }
    else if ((m = l.match(/^(export )?(?:const|let|var|class) (.+?)(?:=|;|$)/))) {
      const lista = /[{[]/.test(m[2].split("=")[0]) ? m[2].split("=")[0].replace(/[{}[\]]/g, "").split(",").map(x => x.trim().split(/[ :]/).at(-1))
        : [...l.replace(/^(export )?(?:const|let|var|class) /, ", ").matchAll(/,\s*([\w$]+)\s*(?==|;|,|$)/g)].map(x => x[1]);
      for (const n of lista.filter(Boolean)) { decl.add(n); if (m[1]) exps.add(n); }
    }
  }
  for (const m of c.matchAll(/^export\s*\{([^}]*)\}/gm))
    for (const s of m[1].split(",").map(x => x.trim()).filter(Boolean)) { const p = s.split(/\s+/); exps.add(p[2] ?? p[0]); }
  mods[f] = { t, c, s, imports, decl, exps };
}
const todos = new Map();
for (const [f, x] of Object.entries(mods)) for (const n of x.decl) if (n.length > 2) (todos.get(n) ?? todos.set(n, []).get(n)).push(f);
let fallos = 0;
const fallo = s => { fallos++; console.log(s); };
for (const [f, x] of Object.entries(mods)) {
  for (const i of x.imports) {
    if (i.desde.startsWith("..")) fallo(`FUERA ${f}:${i.linea} importa ${i.desde}`);
    if (i.orig && mods[i.desde] && !mods[i.desde].exps.has(i.orig)) fallo(`NO EXPORTA ${f}:${i.linea} ${i.orig} de ${i.desde}`);
  }
  const propios = new Set([...x.decl, ...x.imports.map(i => i.local)]);
  // Variables y parámetros locales con el mismo nombre (aproximado: en cualquier sitio del archivo).
  const ids = t => t.split(",").map(p => p.trim().replace(/^\.\.\./, "").split(/[\s=:]/)[0]).filter(Boolean);
  for (const m of x.s.matchAll(/\b(?:const|let|var)\s+([\w$]+)/g)) propios.add(m[1]);
  for (const m of x.s.matchAll(/(?:,\s*)([\w$]+)\s*=(?![=>])/g)) propios.add(m[1]);
  for (const m of x.s.matchAll(/\b(?:const|let|var)\s*[{[]([^}\]]*)[}\]]/g)) ids(m[1].replace(/[\w$]+\s*:/g, "")).forEach(n => propios.add(n));
  for (const m of x.s.matchAll(/function\s*[\w$]*\s*\(([^)]*)\)/g)) ids(m[1].replace(/[{}[\]]/g, "")).forEach(n => propios.add(n));
  for (const m of x.s.matchAll(/\(([^()]*)\)\s*=>/g)) ids(m[1].replace(/[{}[\]]/g, "")).forEach(n => propios.add(n));
  for (const m of x.s.matchAll(/([\w$]+)\s*=>/g)) propios.add(m[1]);
  for (const m of x.s.matchAll(/for\s*\(\s*(?:const|let)\s+(?:([\w$]+)|[{[]([^}\]]*)[}\]])/g)) (m[1] ? [m[1]] : ids(m[2])).forEach(n => propios.add(n));
  const vistos = new Set();
  x.s.split("\n").forEach((l, k) => {
    if (/^\s*import |^\s+[\w$, ]+\} from "/.test(l)) return;
    for (const m of l.matchAll(/(?<![.\w$-])([A-Za-z_$][\w$]*)(?![\w$])/g)) {
      const n = m[1];
      if (!todos.has(n) || propios.has(n) || vistos.has(n)) continue;
      // Clave de objeto ({ n: … }) o texto entre comillas: probablemente no es el nombre.
      if (/^\s*:/.test(l.slice(m.index + n.length)) ) continue;
      vistos.add(n);
      fallo(`SIN IMPORTAR ${f}:${k + 1} ${n} (está en ${todos.get(n).join(", ")})`);
    }
  });
}
const acciones = new Set(), campos = new Set();
for (const x of Object.values(mods)) {
  for (const m of x.c.matchAll(/\b(A|acc)\.([\w$]+)\s*=/g)) acciones.add(m[2]);
  for (const m of x.c.matchAll(/\b(C|cam)\.([\w$]+)\s*=/g)) campos.add(m[2]);
  // Las acciones dentro de Object.assign(A, { … }) no se ven.
}
for (const [f, x] of Object.entries(mods)) {
  for (const m of x.c.matchAll(/data-a="([\w$]+)"/g)) if (!acciones.has(m[1])) fallo(`ACCIÓN SIN DEFINIR ${f}:${x.c.slice(0, m.index).split("\n").length} ${m[1]}`);
  for (const m of x.c.matchAll(/data-c="([\w$]+)"/g)) if (!campos.has(m[1])) fallo(`CAMPO SIN DEFINIR ${f}:${x.c.slice(0, m.index).split("\n").length} ${m[1]}`);
}
console.log(fallos ? `${fallos} avisos (los de palabras dentro de textos son falsos)` : "Sin avisos");
