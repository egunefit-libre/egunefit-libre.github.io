// Editor de Libre mínimo para los tests: DOM falso en globalThis y un almacén en memoria.
const nodo = () => ({ querySelector: () => nodo(), addEventListener() {} });
globalThis.document = { getElementById: nodo, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
globalThis.addEventListener = () => {};
globalThis.innerHeight = 800;
globalThis.location = new URL("http://localhost/editor/");
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });

// Import dinámico tras poner los globales; mismo ?v= que los módulos entre sí (una sola copia del estado).
const R = "../";
export const estado = await import(R + "editor/estado.js?v=0.9.3");
export const plan = await import(R + "editor/plan.js?v=0.9.3");
export const movil = await import(R + "editor/movil.js?v=0.9.3");
export const biblioteca = await import(R + "editor/biblioteca.js?v=0.9.3");
export const { DESCANSO } = await import(R + "nucleo/formato.js?v=0.9.3");

// Crea o reinicia el almacén en memoria. enviados: { idPlan: planEnviado }.
export function montar({ fichas = {}, borrador, enviados = {} } = {}) {
  const a = {
    fichas: () => a.f,
    f: fichas,
    guardarFicha: (id, f) => { a.f[id] = f; },
    nuevaFicha: ficha => { const id = "n" + Object.keys(a.f).length; a.f[id] = ficha; return id; },
    borrador: () => a.b,
    b: borrador,
    guardarBorrador: b => { a.b = b; },
    enviado: id => enviados[id] ?? null,
    generado: () => {},
  };
  estado.ponerAlmacen(a);
  return a;
}
