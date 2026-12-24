// Abre la app y el editor de Libre con datos maliciosos por cada entrada de datos de fuera (enlace, .plan, copias) y
// saca la lista de fallos. Fuera de `npm test`: abre Chrome. Un recorrido cada vez: dos saturan el PC.
//   node test/probar-maliciosos.mjs [--solo texto] [--parte 1/3]
// solo: p. ej. "App · enlace", "App · cop", "Editor · copia del editor". parte: un trozo de los casos (~20 por minuto).
import { fileURLToPath } from "node:url";
import { deCarpeta } from "./navegador.mjs";
import { recorrerMaliciosos } from "./recorrido-malicioso.mjs";
import { HOY, casosApp, casosEditorLibre } from "./casos-maliciosos.mjs";

const opcion = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ""; };
const casos = [...casosApp({ rama: "App", url: "/app/", clave: "egunefit-libre" }), ...casosEditorLibre()];
const { vale, fallos } = await recorrerMaliciosos(casos, { deDonde: deCarpeta(fileURLToPath(new URL("..", import.meta.url))), hoy: HOY,
  solo: opcion("--solo"), parte: opcion("--parte") });
process.exit(vale && !fallos ? 0 : 1);
