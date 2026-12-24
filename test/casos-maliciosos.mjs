// Casos con datos maliciosos de la app (cualquier rama) y del editor de Libre, para recorrido-malicioso.mjs. Datos
// inventados. Se parte de datos buenos y se estropean después: generarPlan y aEnlace limpian campos.
import zlib from "node:zlib";
import { estadoVacio, aplicarPlan, registrar } from "../nucleo/estado.js";
import { aBase64url } from "../nucleo/enlace.js";
import { APP, V_PERSONAL } from "../nucleo/archivo.js";
import { cambiarNombre, revisarDesde } from "../nucleo/edicion.js";
import { planEjemplo } from "./plan-ejemplo.js";
import { ID_MALO, SITIOS_PLAN } from "./ids-malos.js";
import { TEXTO, URL_MALA, INF, aTexto } from "./recorrido-malicioso.mjs";

export const HOY = "2026-12-16";
export const con = (base, f) => { const x = structuredClone(base); f(x); return x; };
const LANZA ={ toString: 1 };   // al pasarlo a texto, lanza
export const LARGO = "9".repeat(400);   // como número, Infinity

// Un caso de datos: [nombre, estropea (muta), { imposible, texto }].
const no = { imposible: true }, ve = { texto: true };

// ---------- Plan (enlace y .plan) ----------

// Día 0: bloque 1, c1 (tiempo); bloque 2, f1 (con peso y alternativa); bloque 3, k1 (tiempo con series).
const f1 = p => p.dias[0].bloques[2].ej[0], c1 = p => p.dias[0].bloques[1].ej[0], k1 = p => p.dias[0].bloques[3].ej[0];
const textosPlan = p => {
  p.cli = p.nota = p.dias[0].n = p.dias[0].bloques[2].n = p.fichas.f1.n = p.fichas.f1.nota = p.fichas.a1.n = f1(p).reps = f1(p).nota = c1(p).desc = TEXTO;
  p.pautas[0] = { t: TEXTO, x: TEXTO };
};
export const PLAN = [
  ["textos", textosPlan, ve],
  ["vídeo que cierra el atributo", p => { p.fichas.f1.vid = TEXTO; }],
  ["vídeo javascript:", p => { p.fichas.f1.vid = URL_MALA; }],
  ["revisar con HTML", p => { p.revisar = TEXTO; }, no],
  ["revisar que no es fecha", p => { p.revisar = "abc"; }, no],
  ["revisar que es un objeto", p => { p.revisar = {}; }, no],
  ["fecha imposible", p => { p.fecha = "2026-02-31"; }, no],
  ["fecha del año 0", p => { p.fecha = "0000-01-01"; }, no],
  ["rev enorme", p => { p.rev = 1e300; }, no],
  ["rev negativa", p => { p.rev = -1; p.pesos = {}; }, no],
  ["kg enorme", p => { p.pesos.f1.kg = 1e300; }, no],
  ["kg infinito", p => { p.pesos.f1.kg = INF; }, no],
  ["kg negativo", p => { p.pesos.f1.kg = -5; }, no],
  ["des enorme", p => { f1(p).des = 1e300; }, no],
  ["esf infinito", p => { f1(p).esf = INF; }, no],
  ["esf negativo", p => { f1(p).esf = -1; }, no],
  ["series 0", p => { f1(p).series = k1(p).series = 0; }],
  ["series negativas", p => { f1(p).series = k1(p).series = -1; }],
  ["tiempo de 400 cifras", p => { c1(p).desc = `${LARGO} min`; k1(p).desc = `${LARGO} s`; }, no],
  ["reps de 400 cifras", p => { f1(p).reps = LARGO; }, no],
  ...SITIOS_PLAN.map(([n, pon]) => [`id malo: ${n}`, p => pon(p, ID_MALO), no]),
];
export const enlace = p => `p1.${aBase64url(zlib.deflateSync(aTexto(p)))}`;
const archivoPlan = p => aTexto({ app: APP, tipo: "plan", plan: p });

// ---------- Copia del móvil ----------

const anotar = (estado, ...regs) => regs.reduce((e, [fecha, r]) => registrar(e, fecha, r), estado);
const serie = (id, peso, mas) => ({ id, series: 3, tot: 3, reps: 10, peso, ps: 3, esf: 7, nota: "Bien", dia: planEjemplo.dias[0].n, ...mas });
// Seis notas: con menos no sale el botón de verlas todas. f1 el último, para que el historial, lo de la última vez y el peso salgan de él.
const conHistorial = { ...anotar(aplicarPlan(estadoVacio(), planEjemplo, "2026-11-18"),
  ["2026-12-01", serie("f1", 10, { por: "a1" })], ["2026-12-04", { id: "c1", hecho: true, seg: 480, nota: "Bien" }], ["2026-12-04", { id: "k1", series: 3, tot: 3, seg: 45, nota: "Bien" }],
  ["2026-12-05", serie("f1", 11, { por: "zz" })], ["2026-12-08", serie("f1", 12)], ["2026-12-14", serie("f1", 13)]), nombres: { zz: "Otro" }, ultimaCopia: "2026-12-10" };
const reg = (e, fecha = "2026-12-14", id = "f1") => e.registros.find(r => r.fecha === fecha && r.id === id);
const deTiempo = e => reg(e, "2026-12-04", "k1");
const COPIA = [
  ["textos del historial", e => { Object.assign(reg(e), { nota: TEXTO, dia: TEXTO }); e.nombres.zz = TEXTO; }, ve],
  ["textos del plan", e => textosPlan(e.plan), ve],
  ["ejercicio propio con HTML", e => { e.cambios = { f2: "c-x" }; e.propios = { "c-x": { n: TEXTO, reg: "srp", o: "f2" } }; }, ve],
  ["tot de 100.000", e => { reg(e).tot = 1e5; }, no],
  ["tot de un billón", e => { reg(e).tot = 1e12; }, no],
  ["tot de hoy, un billón", e => { e.registros.push({ fecha: HOY, id: "f1", series: 1, tot: 1e12 }); }, no],
  ["tot negativo", e => { reg(e).tot = -1; }, no],
  ["tot con decimales", e => { reg(e).tot = 2.5; }, no],
  ["números enormes", e => { Object.assign(reg(e), { peso: 1e300, reps: 1e300, series: 1e300, esf: 1e300 }); deTiempo(e).seg = 1e300; }, no],
  ["números negativos", e => { Object.assign(reg(e), { peso: -5, reps: -5, series: -5, esf: -5 }); deTiempo(e).seg = -5; }, no],
  ["fecha de 1800", e => { reg(e, "2026-12-01").fecha = "1800-01-01"; }, no],
  ["fecha del año 1", e => { reg(e, "2026-12-01").fecha = "0001-01-01"; }, no],
  ["fecha de 9999", e => { reg(e).fecha = "9999-12-31"; }, no],
  ["fecha imposible", e => { reg(e).fecha = "2026-99-99"; }, no],
  ["nota que es un objeto", e => { reg(e).nota = {}; }, no],
  ["nota que lanza", e => { reg(e).nota = LANZA; }, no],
  ["día que es un objeto", e => { reg(e).dia = {}; }, no],
  ["día que lanza", e => { reg(e).dia = LANZA; }, no],
  ["nombre que es un objeto", e => { e.nombres.zz = {}; }, no],
  ["nombre que lanza", e => { e.nombres.zz = LANZA; }, no],
  ["nombres que no es un objeto", e => { e.nombres = 5; }, no],
  ["sin el nombre de un ejercicio", e => { e.nombres = {}; }],
  ["peso con HTML", e => { e.pesos.f1 = TEXTO; }, no],
  ["peso que es un objeto", e => { e.pesos.f1 = {}; }, no],
  ["peso que lanza", e => { e.pesos.f1 = LANZA; }, no],
  ["peso infinito", e => { e.pesos.f1 = INF; }, no],
  ["peso negativo", e => { e.pesos.f1 = -5; }, no],
  ["última copia con HTML", e => { e.ultimaCopia = TEXTO; }, no],
  ["última copia que no es fecha", e => { e.ultimaCopia = "abc"; }, no],
  ["última copia que es un objeto", e => { e.ultimaCopia = {}; }, no],
  ["cambio a un ejercicio que no está", e => { e.cambios = { f1: "nada" }; }],
  ["cambio que es un objeto", e => { e.cambios = { f1: {} }; }, no],
  ["desde enorme", e => { e.desde = { f1: 1e300 }; }, no],
  ["id malo en un registro", e => { reg(e).id = ID_MALO; }, no],
  ["id malo en pesos", e => { e.pesos[ID_MALO] = 5; }, no],
];
const archivoCopia = (e, fecha = "2026-12-10") => aTexto({ app: APP, tipo: "copia", fecha, estado: e });

const a = (accion, mas = "") => `#app [data-a="${accion}"]${mas}`;
const tab = i => a("tab", `[data-i="${i}"]`), ver = j => a("ver", `[data-d="0"][data-j="${j}"]`);
// c1, f1 y k1 por su posición en el día.
const PANTALLAS = [tab(0), ver(3), a("volver"), ver(4), a("volver"), ver(8), a("volver"), tab(1), tab(2), tab("pautas"), tab("hist")];
const CON_HISTORIAL = [...PANTALLAS, a("notas"), a("volver"), a("ejhist", '[data-k="f1"]'), a("volver"), a("datos")];

export const unir = (lista, control, f) => [["control", () => {}, { control: true }], ...lista].map(([n, estropea, mas]) => ({ ...f(con(control, estropea)), ...mas, n }));
// rama: el nombre con que sale; url y clave (de localStorage): las suyas.
export function casosApp({ rama, url, clave }) {
  const pon = que => c => { const { n, ...caso } = c; return { ...caso, nombre: `${rama} · ${que} · ${n}` }; };
  const guarda = e => ({ [clave]: aTexto(e) });
  return [
    ...unir(PLAN, planEjemplo, p => ({ url: `${url}#${enlace(p)}`, pasos: [a("guardar"), ...PANTALLAS, a("datos")] })).map(pon("enlace")),
    // El .plan pasa por el mismo lector que el enlace: basta lo que no llega igual (la hoja de plan nuevo, con su historial).
    ...unir(PLAN.filter(([n]) => ["textos", "esf infinito", "revisar que no es fecha"].includes(n)), con(planEjemplo, p => { p.rev = 3; }), p => ({ url, semilla: guarda(conHistorial),
      pasos: [a("datos"), { archivo: archivoPlan(p) }, '#capa:not([hidden]) .sheet [data-a="usar"]', ...CON_HISTORIAL] })).map(pon(".plan sobre otro")),
    ...unir(COPIA, conHistorial, e => ({ url, pasos: [{ archivo: archivoCopia(e) }, ...CON_HISTORIAL], reabre: { semilla: guardadoComo(clave, archivoCopia(e), "estado"), pasos: CON_HISTORIAL } })).map(pon("copia del móvil")),
    ...unir([["fecha con HTML", () => {}, {}]], conHistorial, e => ({ url, semilla: guarda(conHistorial),
      pasos: [a("datos"), { archivo: archivoCopia(e, TEXTO) }, '#capa:not([hidden]) .sheet [data-a="no"]'] })).map(pon("copia sobre otra")),
  ];
}
// Lo que queda en localStorage tras importarlo: leído y vuelto a escribir (Infinity pasa a null).
function guardadoComo(clave, archivo, parte) { return { [clave]: JSON.stringify(JSON.parse(archivo)[parte]) }; }

// ---------- Copia del editor de Libre ----------

const borrador = con(cambiarNombre(revisarDesde(planEjemplo), "Ana", "Ruiz"), b => { b.revisar = "2027-01-10"; b.pesos.f1 = { kg: 15, rev: b.rev }; });
const personal = { id: planEjemplo.id, borrador, enviado: planEjemplo,
  biblioteca: { ...planEjemplo.fichas, f1: { ...planEjemplo.fichas.f1, zona: 0, def: { series: 3, reps: "10", des: 60 } } },
  movil: { fecha: "2026-12-10", nombres: { zz: "Otro" }, registros: conHistorial.registros.filter(r => r.id === "f1") } };
const enBorrador = f => d => f(d.borrador), pautas = x => d => { d.borrador.pautas = x; };
const enPeso = x => d => { d.borrador.pesos.f1 = x; }, enSesion = x => d => { Object.assign(d.movil.registros.at(-1), x); };
const def = x => d => { Object.assign(d.biblioteca.f1.def, x); };
export const PERSONAL = [
  ["textos del borrador", d => { textosPlan({ ...d.borrador, fichas: d.biblioteca }); Object.assign(d.borrador, { cli: TEXTO, nom: TEXTO, ape: TEXTO, nota: TEXTO, notas: { f1: TEXTO } }); }, ve],
  ["textos del plan enviado", d => { textosPlan(d.enviado); d.borrador = null; }, ve],
  ["textos del historial", d => { d.movil.nombres.zz = TEXTO; }, ve],
  ["vídeo javascript:", d => { d.biblioteca.f1.vid = URL_MALA; }],
  ["pauta vacía", pautas([{}]), no],
  ["pauta null", pautas([null]), no],
  ["pauta que es un número", pautas([5]), no],
  ["pauta con objetos", pautas([{ t: {}, x: {} }]), no],
  ...[["texto", "x"], ["infinito", INF], ["negativo", -1], ["un objeto", {}]].map(([n, des]) => [`des: ${n}`, enBorrador(b => { f1(b).des = des; }), no]),
  ...[["texto", "x"], ["infinito", INF], ["un objeto", {}]].map(([n, des]) => [`def.des: ${n}`, def({ des }), no]),
  ["def con series y esf infinitos", def({ series: INF, esf: INF }), no],
  ["series infinitas", enBorrador(b => { f1(b).series = INF; }), no],
  ["esf infinito", enBorrador(b => { f1(b).esf = INF; }), no],
  ["peso null", enPeso(null), no],
  ["peso que es un número", enPeso(5), no],
  ["kg con HTML", enPeso({ kg: TEXTO, rev: 3 }), no],
  ["kg que es un objeto", enPeso({ kg: {}, rev: 3 }), no],
  ["kg que lanza", enPeso({ kg: LANZA, rev: 3 }), no],
  ["kg infinito", enPeso({ kg: INF, rev: 3 }), no],
  ["revisar con HTML", enBorrador(b => { b.revisar = TEXTO; }), no],
  ["revisar que es un objeto", enBorrador(b => { b.revisar = {}; }), no],
  ["revisar del enviado que no es fecha", d => { d.enviado.revisar = "abc"; d.borrador = null; }, no],
  ["rev enorme", enBorrador(b => { b.rev = 1e300; }), no],
  ["sesión: peso con HTML", enSesion({ peso: TEXTO }), no],
  ["sesión: peso que es un objeto", enSesion({ peso: {} }), no],
  ["sesión: peso que lanza", enSesion({ peso: LANZA }), no],
  ["sesión: peso infinito", enSesion({ peso: INF }), no],
  ["sesión: reps, series y esf que son objetos", enSesion({ reps: {}, series: {}, tot: {}, esf: {} }), no],
  ["sesión: reps que lanzan", enSesion({ reps: LANZA }), no],
  ["sesión: seg con texto", enSesion({ seg: "x" }), no],
  ["sesión: fecha imposible", enSesion({ fecha: "2026-99-99" }), no],
  ["sesión: nombre que es un objeto", d => { d.movil.nombres.zz = {}; }, no],
  ["sesión: nombre que lanza", d => { d.movil.nombres.zz = LANZA; }, no],
  ["historial de fecha imposible", d => { d.movil.fecha = "2026-99-99"; }, no],
  ["zona que no existe", d => { d.biblioteca.f1.zona = 99; }, no],
  ["zona que es un objeto", d => { d.biblioteca.f1.zona = {}; }, no],
  ["alternativa que no está", d => { d.biblioteca.f1.alt = ["nada"]; }],
  ["ejercicio que no está", enBorrador(b => { c1(b).id = "nada"; })],
  ["id malo en el borrador", enBorrador(b => { f1(b).id = ID_MALO; }), no],
];

const e = (accion, mas = "") => `#ed [data-a="${accion}"]${mas}`;
const dia = i => e("dia", `[data-i="${i}"]`), ir = p => e("ir", `[data-p="${p}"]`);
const EDITOR = [ir("plan"), e("fichaDia", '[data-id="f1"]'), dia(1), dia(2), dia(-1), ir("bib"), e("ver", '[data-id="f1"]'), ir("plan"), dia(0), e("generar")];
const PC = { ancho: 1280, alto: 900, tactil: false };
const texto = d => aTexto({ app: APP, tipo: "personal", v: V_PERSONAL, fecha: "2026-12-01", datos: d });

// ---------- El editor en el móvil ----------

const MOVIL = { ancho: 390, alto: 800, tactil: true };
const dlg = accion => `#capa:not([hidden]) .dlg [data-a="${accion}"]`;
const mIr = p => e("mIr", `[data-p="${p}"]`), mDia = i => e("mDia", `[data-i="${i}"]`), mEj = id => e("mEj", `[data-id="${id}"]`);
// Lo que escribe en localStorage quien guarda con JSON.stringify: Infinity queda en null.
const escrito = o => JSON.stringify(JSON.parse(aTexto(o)));
// Los días, las tarjetas de f1 y c1, Pautas, el ⋯ del plan (nombre y nota), la biblioteca con una ficha y pasarlo.
// «nada»: el caso que cambia c1 por un ejercicio que no está.
const RECORRIDO_MOVIL = [mDia(1), mDia(2), mDia(0), mEj("f1"), `${mEj("c1")}, ${mEj("nada")}`, e("mPautas"), e("mPlanMas"), dlg("mNombrePlan"), dlg("cerrar"),
  e("mPlanMas"), dlg("mNotaPlan"), dlg("cerrar"), mIr("bib"), e("mFicha", '[data-id="f1"]'), e("mAtras"), mIr("dia"), e("mPlanMas"), dlg("mPasar")];
function casosMovil() {
  const editor = "/editor/", clave = "egunefit-libre-editor", app = "egunefit-libre";
  // Solo el control tiene que llegar a copiar el enlace: con datos raros, el editor puede negarse a generarlo.
  const alFinal = x => ({ ...x, pasos: [...x.pasos, dlg("mCopiar")] });
  const pon = que => ({ n, ...caso }) => ({ url: editor, ...caso, ...(caso.control && { ...alFinal(caso), sale: "Enlace copiado", reabre: caso.reabre && alFinal(caso.reabre) }),
    pantalla: MOVIL, nombre: `Editor móvil · ${que} · ${n}` });
  const abrir = x => [e("mAbrir"), { archivo: x }];
  // En el móvil el editor no enseña el historial: su texto no tiene que salir.
  const copias = unir(PERSONAL, personal, d => ({ pasos: [...abrir(texto(d)), ...RECORRIDO_MOVIL], reabre: { semilla: guardadoComo(clave, texto(d), "datos"), pasos: RECORRIDO_MOVIL } }))
    .map(c => (c.n === "textos del historial" ? { ...c, texto: false } : c));
  // Lo guardado por la app, que el editor lee. Si no vale, es como no tener plan: eso cuenta como rechazado.
  const deApp = (url, antes) => unir(PLAN, planEjemplo, p => ({ url, rechazo: [/Crea tu plan/],
    semilla: { [app]: escrito({ ...conHistorial, plan: p }) }, pasos: [...antes, ...RECORRIDO_MOVIL] }));

  // Al revés: lo guardado por el editor, que la app lee para su botón de editar y para la hoja de borrar. La app no lo
  // enseña, así que ningún texto tiene que salir.
  const enApp = (lista, semillaApp, pasos) => unir(lista, personal, d => ({ url: "/app/", semilla: { ...semillaApp, [clave]: escrito(d) }, pasos }))
    .map(({ n, texto: _, ...c }) => ({ ...c, ...(c.control && { sale: "Seguir editando mi plan" }), pantalla: MOVIL, n }));
  const raros = [...PERSONAL,
    ["borrador que es un número", d => { d.borrador = 5; }, no],
    ["biblioteca que es un texto", d => { d.biblioteca = "x"; }, no],
    ["biblioteca null", d => { d.biblioteca = null; }, no],
    ["enviado sin días", d => { delete d.enviado.dias; }, no],
    ["enviado sin días y sin borrador", d => { delete d.enviado.dias; d.borrador = null; }, no],
  ];
  const noBorrar = '#capa:not([hidden]) .sheet [data-a="no"]';
  const conPlan = [tab(0), tab("pautas"), a("datos"), a("borrar"), noBorrar, a("volver")];
  // Sin plan, a Ajustes solo se llega con un archivo que no vale.
  const sinPlanApp = [{ archivo: '{"a":1}' }, a("borrar"), noBorrar, a("volver")];

  return [
    ...copias.map(pon("copia del editor")),
    ...unir(PLAN, planEjemplo, p => ({ pasos: [e("mAbrir"), { escribe: ["#l-enlace", `https://x.es/#${enlace(p)}`] }, "#l-form-abrir button.btn:not(.alt)", ...RECORRIDO_MOVIL] })).map(pon("enlace")),
    ...unir([["textos", textosPlan, ve]], planEjemplo, p => ({ pasos: [...abrir(archivoPlan(p)), ...RECORRIDO_MOVIL] })).map(pon(".plan")),
    ...deApp(editor, [e("editarSi")]).map(pon("lo de la app, sin plan propio")),
    ...deApp(`${editor}#editar`, []).map(pon("lo de la app, con #editar")),
    ...enApp(raros, { [app]: escrito(conHistorial) }, conPlan).map(({ n, ...c }) => ({ ...c, nombre: `Editor móvil · en la app con plan · ${n}` })),
    ...enApp(raros, {}, sinPlanApp).map(({ n, ...c }) => ({ ...c, nombre: `Editor móvil · en la app sin plan · ${n}` })),
  ];
}

export function casosEditorLibre() {
  const url = "/editor/", clave = "egunefit-libre-editor", pantalla = PC;
  const pon = que => ({ n, ...caso }) => ({ ...caso, ...(caso.control && { sale: "Escanéalo con la cámara" }), url, pantalla, nombre: `Editor · ${que} · ${n}` });
  const abrir = x => [e("abrir"), { archivo: x }];
  return [
    ...unir(PERSONAL, personal, d => ({ pasos: [...abrir(texto(d)), ...EDITOR], reabre: { semilla: guardadoComo(clave, texto(d), "datos"), pasos: EDITOR } })).map(pon("copia del editor")),
    ...unir(PLAN, planEjemplo, p => ({ pasos: [e("abrir"), { escribe: ["#l-enlace", `https://x.es/#${enlace(p)}`] }, "#l-form-abrir button.btn:not(.alt)", ...EDITOR] })).map(pon("enlace")),
    ...unir([["textos", textosPlan, ve]], planEjemplo, p => ({ pasos: [...abrir(archivoPlan(p)), ...EDITOR] })).map(pon(".plan")),
    // Solo lo que el editor lee de ella: las sesiones, los nombres y los propios.
    ...unir(COPIA.filter(([n]) => /textos del hist|números|fecha|nombre/.test(n)), conHistorial, x => ({ semilla: { [clave]: JSON.stringify({ ...personal, movil: undefined }) },
      pasos: [...abrir(archivoCopia(x)), ...EDITOR] })).map(pon("copia del móvil")),
    ...casosMovil(),
  ];
}
