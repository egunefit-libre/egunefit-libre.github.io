import { test } from "node:test";
import assert from "node:assert/strict";
import { validarPlan, V_ESTADO } from "../nucleo/formato.js?v=0.9.1";
import { estadoVacio, aplicarPlan } from "../nucleo/estado.js?v=0.9.1";
import { planDeLaApp, planAPasar, alEditar, sinUsar, sinDatos, pideInstalar, seguirEnSafari, sigueEnSafari } from "../editor/entrenar.js?v=0.9.1";
import { datosLibre } from "../editor/almacen.js?v=0.9.1";
import { generarPlan } from "../nucleo/edicion.js?v=0.9.1";
import { planEjemplo } from "./plan-ejemplo.js";

// enviado: el plan de ejemplo (rev 2). Sin cambios: lo que se generaría de su revisión siguiente (rev 3). Con cambios:
// además, un peso puesto en el borrador (f3, rev 3) y otra nota.
const enviado = planEjemplo;
const sinCambios = () => ({ ...structuredClone(enviado), rev: enviado.rev + 1, fecha: "2026-12-01" });
const conCambios = () => {
  const p = sinCambios();
  p.nota = "Nota nueva";
  p.pesos.f3 = { kg: 5, rev: p.rev };
  return p;
};
// Lo que tiene la app: el enviado con otra revisión y, si se dice, algo cambiado.
const enApp = (rev = enviado.rev, f = () => {}) => {
  const p = { ...structuredClone(enviado), rev };
  f(p);
  return p;
};
const otraNota = p => { p.nota = "La de otro dispositivo"; };

// ---------- planDeLaApp ----------

test("planDeLaApp: sin datos, ilegibles, inválidos, de una versión más nueva o sin plan → null", () => {
  const malos = [null, "", "{roto", "5", "{}", JSON.stringify({ ...estadoVacio(), pesos: 3 }),
    JSON.stringify({ ...estadoVacio(), plan: { v: 1 } }), JSON.stringify({ ...estadoVacio(), v: V_ESTADO + 1, plan: planEjemplo }),
    JSON.stringify(estadoVacio())];
  for (const texto of malos) assert.equal(planDeLaApp(texto), null, String(texto));
});

test("planDeLaApp: estado válido → su plan", () => {
  assert.deepEqual(planDeLaApp(JSON.stringify(aplicarPlan(estadoVacio(), planEjemplo))), planEjemplo);
});

// ---------- planAPasar ----------

test("planAPasar: sin enviado ni plan en la app → revisión nueva con el plan tal cual", () => {
  const plan = conCambios();
  for (const aLaApp of [true, false]) assert.deepEqual(planAPasar(plan, null, null, aLaApp), { plan, nuevo: true, pregunta: false });
});

test("planAPasar: con cambios y la app con el último enviado → revisión nueva, sin preguntar", () => {
  const r = planAPasar(conCambios(), enviado, enApp(), true);
  assert.deepEqual(r, { plan: conCambios(), nuevo: true, pregunta: false });
});

test("planAPasar: sin cambios y la app sin plan, con otro o por detrás con lo mismo → el enviado, el mismo objeto", () => {
  for (const app of [null, enApp(9, p => { p.id = "otro0001abcd"; }), enApp(1)]) {
    const r = planAPasar(sinCambios(), enviado, app, true);
    assert.equal(r.plan, enviado);
    assert.equal(r.nuevo, false);
    assert.equal(r.pregunta, false);
  }
});

test("planAPasar: la app por detrás con otro contenido → el enviado; pregunta salvo que sea el que compartieron", () => {
  const app = enApp(1, otraNota);
  for (const [compartido, pregunta] of [[undefined, true], [enviado, true], [app, false], [{ ...app, rev: 9, fecha: "2026-01-01" }, false]]) {
    const r = planAPasar(sinCambios(), enviado, app, true, compartido);
    assert.equal(r.plan, enviado);
    assert.deepEqual([r.nuevo, r.pregunta], [false, pregunta], `compartido rev ${compartido?.rev}`);
  }
});

test("planAPasar: la app con la versión que compartieron, aunque su revisión sea mayor → nueva tras la suya, sin preguntar", () => {
  const app = enApp(7, otraNota);
  const r = planAPasar(sinCambios(), enviado, app, true, app);
  assert.deepEqual([r.plan.rev, r.nuevo, r.pregunta], [8, true, false]);
});

test("planAPasar: la app por detrás pero con un peso distinto de revisión no posterior a la suya → nueva, y llega", () => {
  const app = enApp(1, p => { p.pesos.f5 = { kg: 3, rev: 1 }; });
  const r = planAPasar(sinCambios(), enviado, app, true, app);
  assert.deepEqual([r.nuevo, r.pregunta, r.plan.rev], [true, false, 3]);
  assert.equal(aplicarPlan(aplicarPlan(estadoVacio(), app), r.plan).pesos.f5, 8);
});

test("planAPasar: sin cambios pero la app con igual o mayor revisión y otro contenido → nueva tras la suya, y pregunta", () => {
  for (const rev of [2, 5]) {
    const r = planAPasar(sinCambios(), enviado, enApp(rev, otraNota), true);
    assert.equal(r.nuevo, true);
    assert.equal(r.pregunta, true);
    assert.equal(r.plan.rev, rev + 1);
    assert.equal(r.plan.nota, enviado.nota);
  }
});

test("planAPasar: la app por delante con lo mismo que el enviado → nueva tras la suya, sin preguntar", () => {
  const r = planAPasar(sinCambios(), enviado, enApp(7), true);
  assert.equal(r.nuevo, true);
  assert.equal(r.pregunta, false);
  assert.equal(r.plan.rev, 8);
  assert.deepEqual(r.plan.pesos, enviado.pesos);
});

test("planAPasar: para otro dispositivo, la app ya con lo que hay en el editor → nueva, sin preguntar", () => {
  const app = { ...conCambios(), rev: 7 };
  for (const env of [enviado, null]) {
    const r = planAPasar(conCambios(), env, app, false);
    assert.deepEqual([r.plan.rev, r.nuevo, r.pregunta], [8, true, false]);
  }
});

test("planAPasar: los pesos puestos en el borrador pasan a la revisión nueva; los demás conservan la suya", () => {
  const r = planAPasar(conCambios(), enviado, enApp(7), true);
  assert.equal(r.pregunta, false);
  assert.equal(r.plan.rev, 8);
  assert.deepEqual(r.plan.pesos, { f1: { kg: 12, rev: 2 }, f5: { kg: 8, rev: 1 }, f3: { kg: 5, rev: 8 } });
});

test("planAPasar: si pregunta, también pasan a la nueva los pesos distintos de los de la app o que ella no tiene", () => {
  const plan = sinCambios();
  plan.pesos.f3 = { kg: 5, rev: 2 };   // de una revisión anterior, y la app no lo tiene
  const app = enApp(7, p => { otraNota(p); p.pesos.f1 = { kg: 20, rev: 7 }; });
  const r = planAPasar(plan, enviado, app, true);
  assert.equal(r.pregunta, true);
  assert.deepEqual(r.plan.pesos, { f1: { kg: 12, rev: 8 }, f5: { kg: 8, rev: 1 }, f3: { kg: 5, rev: 8 } });
});

test("planAPasar: la revisión de otro plan en la app no influye", () => {
  const r = planAPasar(conCambios(), enviado, enApp(50, p => { p.id = "otro0001abcd"; }), true);
  assert.deepEqual(r, { plan: conCambios(), nuevo: true, pregunta: false });
});

test("planAPasar: para otro dispositivo y sin cambios → el enviado tal cual, aunque la app vaya por delante", () => {
  for (const app of [enApp(), enApp(9)]) {
    const r = planAPasar(sinCambios(), enviado, app, false);
    assert.equal(r.plan, enviado);
    assert.equal(r.nuevo, false);
    assert.equal(r.pregunta, false);
  }
});

test("planAPasar: para otro dispositivo, sin cambios y la app con una versión no vista → el enviado tal cual, y pregunta", () => {
  for (const rev of [1, 2, 9]) {
    const r = planAPasar(sinCambios(), enviado, enApp(rev, otraNota), false);
    assert.equal(r.plan, enviado);
    assert.deepEqual([r.nuevo, r.pregunta], [false, true], `rev ${rev}`);
    const vista = planAPasar(sinCambios(), enviado, enApp(rev, otraNota), false, enApp(rev, otraNota));
    assert.deepEqual([vista.nuevo, vista.pregunta], [false, false], `vista, rev ${rev}`);
  }
});

// Todas las combinaciones de revisiones del plan de la app, del generado y de sus pesos, y de lo que compartieron.
test("planAPasar → aplicarPlan, hacia la app: los pesos del editor llegan siempre", () => {
  const revs = [1, 2, 3, 5];
  const conPesos = (rev, pesos) => ({ ...structuredClone(enviado), rev, pesos: structuredClone(pesos) });
  const hasta = rev => revs.filter(r => r <= rev);
  // Pesos posibles de un plan de esa revisión: f1 igual o distinto, puesto en cualquier revisión hasta la suya; f3, o no.
  const pesosDe = rev => hasta(rev).flatMap(r => [12, 20].flatMap(kg => [
    { f1: { kg, rev: r } }, { f1: { kg, rev: r }, f3: { kg: 5, rev: r } },
  ]));
  let n = 0;
  for (const rApp of revs) for (const pApp of pesosDe(rApp)) {
    const app = conPesos(rApp, pApp), estado = aplicarPlan(estadoVacio(), app);
    for (const rEnv of revs) for (const pEnv of pesosDe(rEnv)) {
      const env = conPesos(rEnv, pEnv);
      const borradores = [{ ...conPesos(rEnv + 1, pEnv) },
        { ...conPesos(rEnv + 1, { ...pEnv, f1: { kg: 7, rev: rEnv + 1 } }), nota: "cambiada" }];
      for (const plan of borradores) for (const compartido of [null, app, env]) {
        const { plan: dado } = planAPasar(plan, env, app, true, compartido);
        const { pesos } = aplicarPlan(estado, dado);
        for (const [id, x] of Object.entries(plan.pesos))
          if (pesos[id] !== x.kg) assert.fail(JSON.stringify({ id, app: [rApp, pApp], enviado: [rEnv, pEnv], plan: plan.pesos, compartido: compartido?.rev, dado: [dado.rev, dado.pesos] }));
        n++;
      }
    }
  }
  assert.ok(n > 9000, String(n));
});

// Las combinaciones de borrador, enviado, plan de la app y destino.
const casos = () => [sinCambios(), conCambios()].flatMap(plan => [enviado, null].flatMap(env =>
  [null, enApp(1), enApp(), enApp(7), enApp(7, otraNota), enApp(9, p => { p.id = "otro0001abcd"; })]
    .flatMap(app => [true, false].map(aLaApp => [plan, env, app, aLaApp]))));

test("planAPasar: lo que da es un plan válido y no muta lo que recibe", () => {
  for (const caso of casos()) {
    const copia = structuredClone(caso);
    validarPlan(planAPasar(...caso).plan);
    assert.deepEqual(caso, copia);
  }
});

test("planAPasar → aplicarPlan: la app se queda con los pesos del editor", () => {
  for (const app of [null, enApp(1), enApp(7), enApp(7, p => { otraNota(p); p.pesos.f1 = { kg: 20, rev: 7 }; }),
    enApp(9, p => { p.id = "otro0001abcd"; p.pesos.f1 = { kg: 20, rev: 9 }; })]) {
    const antes = app ? aplicarPlan(estadoVacio(), app) : estadoVacio();
    const { plan } = planAPasar(conCambios(), enviado, app, true);
    const { pesos } = aplicarPlan(antes, plan);
    assert.deepEqual({ f1: pesos.f1, f3: pesos.f3, f5: pesos.f5 }, { f1: 12, f3: 5, f5: 8 }, `app ${app?.id} rev ${app?.rev}`);
  }
});

// ---------- alEditar y sinUsar ----------

// Lo guardado por el editor, con el plan de ejemplo como último enviado y sus ejercicios propios en la biblioteca.
const editor = mas => ({ id: enviado.id, biblioteca: enviado.fichas,borrador: null, enviado, ...mas });
const otroPlan = p => { p.id = "otro0001abcd"; };
// [qué, lo del editor, plan de la app, alEditar, sinUsar]
const comprueba = casos => () => {
  for (const [que, datos, app, edita, medias] of casos) {
    const copia = structuredClone([datos, app]);
    assert.deepEqual([alEditar(datos, app), sinUsar(datos, app)], [edita, medias], que);
    assert.deepEqual([datos, app], copia, `${que}: muta lo que recibe`);
  }
};

test("alEditar y sinUsar: editor vacío → abre el de la app, tenga el id que tenga", comprueba([
  ["mismo id", editor({ enviado: null }), enApp(), "abre", false],
  ["otro id", editor({ enviado: null }), enApp(9, otroPlan), "abre", false],
]));

test("alEditar y sinUsar: mismo plan, app igual o por delante con lo mismo → sigue; con borrador, hay cambios sin usar", comprueba(
  [2, 7].flatMap(rev => [
    [`rev ${rev} sin borrador`, editor(), enApp(rev), "sigue", false],
    [`rev ${rev} con borrador`, editor({ borrador: conCambios() }), enApp(rev), "sigue", true],
  ])));

test("alEditar y sinUsar: la app por detrás de lo enviado, con lo que compartieron → sigue; sin usar si hay borrador u otro contenido", comprueba([
  ["mismo contenido sin borrador", editor(), enApp(1), "sigue", false],
  ["otro contenido sin borrador", editor({ enApp: enApp(1, otraNota) }), enApp(1, otraNota), "sigue", true],
  ["mismo contenido con borrador", editor({ borrador: conCambios() }), enApp(1), "sigue", true],
  ["otro contenido con borrador", editor({ borrador: conCambios(), enApp: enApp(1, otraNota) }), enApp(1, otraNota), "sigue", true],
]));

test("alEditar y sinUsar: la app ya usó lo generado (enApp) y tiene otra versión → abre sin borrador, pregunta con él", comprueba(
  [1, 2, 7].flatMap(rev => [
    [`rev ${rev} sin borrador`, editor({ enApp: enviado }), enApp(rev, otraNota), "abre", false],
    [`rev ${rev}, lo compartido en otra revisión`, editor({ enApp: enApp(9) }), enApp(rev, otraNota), "abre", false],
    [`rev ${rev} con borrador`, editor({ enApp: enviado, borrador: conCambios() }), enApp(rev, otraNota), "pregunta", false],
  ])));

test("sinUsar: por contenido; un cambio deshecho a mano no cuenta, uno de la biblioteca que llega al plan, sí", () => {
  const biblioteca = structuredClone(enviado.fichas);
  assert.equal(sinUsar(editor({ biblioteca, borrador: sinCambios() }), enApp()), false);
  assert.equal(sinUsar(editor({ biblioteca, borrador: conCambios() }), enApp()), true);
  biblioteca.f1.n = "Otro nombre";
  assert.equal(sinUsar(editor({ biblioteca }), enApp()), true);
  assert.equal(sinUsar(editor({ biblioteca, borrador: { ...sinCambios(), dias: [] } }), enApp()), true);   // le falta algo
});

test("alEditar y sinUsar: la app con otro contenido y lo generado sin usar en ella → pregunta, haya o no borrador", comprueba(
  [1, 2, 7].flatMap(rev => [null, enApp(1, p => { p.nota = "La de antes"; })].flatMap(compartido => [
    [`rev ${rev} sin borrador`, editor({ enApp: compartido }), enApp(rev, otraNota), "pregunta", false],
    [`rev ${rev} con borrador`, editor({ enApp: compartido, borrador: conCambios() }), enApp(rev, otraNota), "pregunta", false],
  ]))));

test("alEditar y sinUsar: otro plan en la app → pregunta, haya o no borrador", comprueba([
  ["solo enviado", editor(), enApp(9, otroPlan), "pregunta", false],
  ["con borrador", editor({ borrador: conCambios() }), enApp(9, otroPlan), "pregunta", false],
  ["solo borrador", editor({ borrador: conCambios(), enviado: null }), enApp(9, otroPlan), "pregunta", false],
]));

test("alEditar y sinUsar: mismo id y solo borrador, nunca generado → pregunta", comprueba([
  ["solo borrador", editor({ borrador: conCambios(), enviado: null }), enApp(), "pregunta", false],
]));

// ---------- Recorridos: el editor y la app del móvil, y el PC ----------

// El editor de este móvil con el plan de ejemplo (rev 1, sin pesos) usándose en la app.
function movil() {
  const m = new Map(), d = datosLibre({ getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, "r", () => {});
  const plan1 = { ...structuredClone(planEjemplo), rev: 1, pesos: {} };
  d.abrirPlan(plan1, true);
  return { d, plan1, app: aplicarPlan(estadoVacio(), plan1) };
}
// Lo que hace «Pasar el plan» a otro dispositivo, con la confirmación aceptada si pregunta.
function pasarAOtro(d, app, peso) {
  if (peso !== undefined) d.guardarBorrador({ ...d.borrador(), pesos: { ...d.borrador().pesos, f1: { kg: peso, rev: d.borrador().rev } } });
  const listo = generarPlan(d.borrador(), d.fichas(), "2026-12-02");
  const r = planAPasar(listo, d.enviado(), app.plan, false, d.enApp());
  if (app.plan && !r.pregunta) d.compartido(app.plan);
  if (r.nuevo) d.generado(r.plan);
  return r;
}
// La app acepta del PC otra versión de la revisión 2.
const delPC = (plan1, rev, nota) => ({ ...structuredClone(plan1), rev, nota });

test("recorrido: rev 2 y 3 pasadas a otro y la app con otra rev 2 del PC → «Entrenar» pregunta y, al seguir, el peso llega", () => {
  const m = movil();
  assert.equal(pasarAOtro(m.d, m.app, 30).plan.rev, 2);
  m.d.guardarBorrador({ ...m.d.borrador(), nota: "Otra del móvil" });
  assert.equal(pasarAOtro(m.d, m.app).plan.rev, 3);
  const app = aplicarPlan(m.app, delPC(m.plan1, 2, "La del PC"));
  assert.equal(app.pesos.f1, undefined);
  const r = planAPasar(generarPlan(m.d.borrador(), m.d.fichas(), "2026-12-03"), m.d.enviado(), app.plan, true, m.d.enApp());
  assert.equal(r.pregunta, true);
  assert.equal(aplicarPlan(app, r.plan).pesos.f1, 30);
  assert.ok(r.plan.rev > app.plan.rev);
});

test("recorrido: rev 3 pasada a otro y la app con otra rev 3 del PC → «Editar mi plan» pregunta", () => {
  const m = movil();
  m.d.guardarBorrador({ ...m.d.borrador(), nota: "Del móvil, 2" });
  pasarAOtro(m.d, m.app);
  m.d.guardarBorrador({ ...m.d.borrador(), nota: "Del móvil, 3" });
  assert.equal(pasarAOtro(m.d, m.app).plan.rev, 3);
  const app = aplicarPlan(m.app, delPC(m.plan1, 3, "La del PC"));
  assert.equal(alEditar(m.d.copia(), app.plan), "pregunta");
  // Y si la app sigue con la de antes, el editor sigue con lo suyo.
  assert.equal(alEditar(m.d.copia(), m.app.plan), "sigue");
});

// ---------- sinDatos, pideInstalar y seguirEnSafari ----------

const j = JSON.stringify;
const editorVacio = { id: "x", biblioteca: {}, borrador: null, enviado: null };

test("sinDatos: sin nada guardado, o guardado pero vacío → true", () => {
  for (const [app, ed] of [[null, null], [j(estadoVacio()), null], [null, j(editorVacio)], [j(estadoVacio()), j(editorVacio)], [null, "{}"]])
    assert.equal(sinDatos(app, ed), true, `${app} ${ed}`);
});

test("sinDatos: plan, sesiones, borrador, enviado, biblioteca, movil o algo ilegible → false", () => {
  const apps = [j({ ...estadoVacio(), plan: planEjemplo }), j({ ...estadoVacio(), registros: [{ fecha: "2026-12-01", id: "f1" }] }), "{roto", ""];
  const editores = [...[{ borrador: planEjemplo }, { enviado: planEjemplo }, { biblioteca: { "c-mio": { n: "Mío" } } }, { movil: {} }]
    .map(m => j({ ...editorVacio, ...m })), "{roto", ""];
  for (const app of apps) assert.equal(sinDatos(app, null), false, app);
  for (const ed of editores) assert.equal(sinDatos(null, ed), false, ed);
});

// Al final: «Seguir en Safari» se recuerda también en el módulo, y ya no vuelve a pedirlo.
test("pideInstalar: mira las claves de la app y del editor; tras seguirEnSafari no pide, aunque no se pueda guardar", () => {
  const almacen = (datos = {}) => ({ getItem: k => datos[k] ?? null, setItem: (k, v) => { datos[k] = v; } });
  const poner = (nombre, value) => Object.defineProperty(globalThis, nombre, { configurable: true, value });
  poner("sessionStorage", almacen());
  poner("localStorage", almacen());
  assert.equal(pideInstalar("c"), true);
  poner("localStorage", almacen({ "c-editor": j({ ...editorVacio, borrador: planEjemplo }) }));
  assert.equal(pideInstalar("c"), false);
  poner("localStorage", almacen({ c: j({ ...estadoVacio(), plan: planEjemplo }) }));
  assert.equal(pideInstalar("c"), false);
  poner("localStorage", almacen());
  poner("sessionStorage", almacen({ "c-en-safari": "1" }));   // marcado en la otra página de la pestaña
  assert.equal(pideInstalar("c"), false);
  poner("sessionStorage", { getItem: () => null, setItem: () => { throw new Error("no deja"); } });
  assert.equal(pideInstalar("c"), true);
  assert.equal(sigueEnSafari("c"), false);
  seguirEnSafari("c");
  assert.equal(pideInstalar("c"), false);
  assert.equal(sigueEnSafari("c"), true);
});
