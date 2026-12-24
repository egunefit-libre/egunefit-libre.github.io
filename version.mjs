// npm run version 1.0.0: pone la versión en VERSION de app/app.js y en cada ?v=. CHANGELOG.md, a mano.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const nueva = process.argv[2] ?? "";
if (!/^\d+\.\d+\.\d+$/.test(nueva)) { console.error("Uso: npm run version 1.0.0"); process.exit(1); }

const cambiar = (f, a, b) => {
  const t = fs.readFileSync(f, "utf8"), n = t.replace(a, b);
  if (n !== t) { fs.writeFileSync(f, n); return 1; }
  return 0;
};
const APP = path.join(RAIZ, "app/app.js");
const vieja = /const VERSION = "([\d.]+)"/.exec(fs.readFileSync(APP, "utf8"))[1];
let n = cambiar(APP, /const VERSION = "[\d.]+"/, `const VERSION = "${nueva}"`);
for (const f of fs.globSync("**/*.{js,mjs,html,css}", { cwd: RAIZ, exclude: ["vendor/**", "node_modules/**"] }))
  n += cambiar(path.join(RAIZ, f), /\?v=\d+\.\d+\.\d+\b/g, `?v=${nueva}`);
console.log(`${vieja} → ${nueva}: ${n} cambios. Falta CHANGELOG.md.`);
