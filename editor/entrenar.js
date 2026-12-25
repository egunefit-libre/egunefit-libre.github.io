// Entre el editor y la app, en el mismo móvil: qué plan tiene la app y qué se le manda (ADR 0098). Sin pantallas; las de
// Libre están en movil-libre.js y en app/libre.js. plan: lo que se generaría ahora; enviado: el último generado, o null; app: el plan con
// el que se entrena, o null.
import { migrarEstado, validarEstado, ErrorPlan } from "../nucleo/formato.js?v=0.9.1";
import { conBase } from "../nucleo/biblioteca.js?v=0.9.1";
import { generarPlan, revisarDesde, sinFechaRara } from "../nucleo/edicion.js?v=0.9.1";
import { mismoPlan } from "../nucleo/enlace.js?v=0.9.1";

// El plan de los datos guardados de la app (texto). Ilegibles o de una versión más nueva: como si no tuviera plan.
export function planDeLaApp(texto) {
  try {
    const e = migrarEstado(JSON.parse(texto));
    validarEstado(e);
    return e.plan;
  } catch { return null; }
}

// ¿Ni la app ni el editor tienen nada que perder? Sus datos guardados, en texto. Ilegibles, cuentan como datos.
export function sinDatos(app, editor) {
  try {
    const a = JSON.parse(app), e = JSON.parse(editor);
    return !a?.plan && !a?.registros?.length && !e?.borrador && !e?.enviado && !e?.movil && !Object.keys(e?.biblioteca ?? {}).length;
  } catch { return false; }
}
// iPhone: Safari y la app instalada no comparten datos, así que en Safari se pide instalar antes de empezar (ADR 0103).
// Quien toca «Seguir en Safari», en la app o en el editor, no lo vuelve a ver en esa pestaña.
let enSafari = false;   // si no se puede guardar la marca
export const sigueEnSafari = claves => enSafari || !!sessionStorage.getItem(`${claves}-en-safari`);
export const pideInstalar = claves => !sigueEnSafari(claves) && sinDatos(localStorage.getItem(claves), localStorage.getItem(`${claves}-editor`));
export function seguirEnSafari(claves) {
  enSafari = true;
  try { sessionStorage.setItem(`${claves}-en-safari`, "1"); } catch { /* vale hasta recargar */ }
}

// La marca con la que el editor le dice a la app que el plan viene de él y ya está confirmado: vale una vez y solo para ese
// plan. No va en el enlace: uno recibido de fuera podría llevarla.
const marca = plan => `${plan.id} ${plan.rev}`;
export const marcarDelEditor = (claves, plan) => sessionStorage.setItem(`${claves}-del-editor`, marca(plan));
export function vieneDelEditor(claves, plan) {
  const clave = `${claves}-del-editor`, puesta = sessionStorage.getItem(clave);
  sessionStorage.removeItem(clave);
  return puesta === marca(plan);
}

// ¿Ha visto el editor el plan que tiene la app? Lo ha visto si dice lo mismo que el último generado o que enApp, el último
// que compartieron. Por contenido y no por revisión: otro dispositivo puede haber hecho otra con un número menor (ADR 0104).
const visto = (app, enviado, enApp) => !!enviado && mismoPlan(app, enviado) || !!enApp && mismoPlan(app, enApp);

// Qué plan se pasa: { plan, nuevo, pregunta }. nuevo: es una revisión nueva, por guardar; si no, el último generado tal
// cual. pregunta: la app tiene otra versión que el editor no ha visto; antes de seguir, hay que confirmarlo. aLaApp: es
// para la app de este móvil, que no hace caso de una revisión igual o anterior a la suya, ni de los pesos que no sean
// posteriores; para otro dispositivo, vale el último generado si no hay cambios.
export function planAPasar(plan, enviado, app, aLaApp, enApp) {
  const suyo = app?.id === plan.id;
  const pregunta = suyo && !mismoPlan(app, plan) && !visto(app, enviado, enApp);
  const otroPeso = ([id, x]) => app.pesos[id]?.kg !== x.kg;
  const sirve = () => !aLaApp || !suyo || app.rev < enviado.rev && !Object.entries(enviado.pesos).some(p => otroPeso(p) && p[1].rev <= app.rev);
  if (enviado && mismoPlan(plan, enviado) && sirve()) return { plan: enviado, nuevo: false, pregunta };
  // La revisión, detrás de la del editor y de la de la app, y con ella los pesos puestos en este borrador y los que no son
  // los de la app.
  const rev = Math.max(plan.rev, suyo ? app.rev + 1 : 0), conLaApp = suyo && (aLaApp || pregunta);
  const pesos = Object.fromEntries(Object.entries(plan.pesos).map(([id, x]) =>
    [id, x.rev === plan.rev || conLaApp && otroPeso([id, x]) ? { ...x, rev } : x]));
  return { plan: { ...plan, rev, pesos }, nuevo: true, pregunta };
}

// Al revés, de la app al editor («Editar mi plan», ADR 0101). datos: lo guardado por el editor (almacen.js). "abre" el de
// la app; "sigue" con lo del editor, que ya parte de él; o "pregunta", si se perdería otro plan, unos cambios hechos sobre
// una versión que no es la de la app o un plan generado que la app no ha llegado a usar.
export function alEditar({ id, borrador, enviado, enApp }, app) {
  if (!borrador && !enviado) return "abre";
  if (id !== app.id) return "pregunta";
  if (enviado && visto(app, enviado, enApp)) return "sigue";
  return !borrador && enApp && mismoPlan(enviado, enApp) ? "abre" : "pregunta";
}
// ¿Tiene el editor cambios de este plan que la app no usa? Por contenido, como su botón (alDia, movil-libre.js): un cambio
// deshecho a mano no cuenta y uno de la biblioteca que llega al plan, sí. Con un plan al que le falta algo, sí.
export function sinUsar(datos, app) {
  if (alEditar(datos, app) !== "sigue") return false;
  try {
    const b = sinFechaRara(datos.borrador ?? revisarDesde(datos.enviado));
    return !mismoPlan(generarPlan(b, conBase(datos.biblioteca), app.fecha), app);
  } catch (e) { if (e instanceof ErrorPlan) return true; throw e; }
}
