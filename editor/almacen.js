// Datos del editor de Libre: un solo plan, guardado en este navegador (ADR 0009, 0010). Todo va en una clave de
// localStorage: { id, biblioteca, borrador, enviado, movil?, enApp? }. id: el del plan, fijo (nuevoId); biblioteca: las
// fichas propias y los cambios a las de base (conBase); borrador: el plan que se edita, o null si no ha cambiado
// desde el último generado; enviado: el último plan generado; movil: el historial importado de la app (importarMovil);
// enApp: el último plan compartido con la app. Sin pantallas: libre.js lo monta como almacén (estado.js).
import { conBase, ponerFicha, entradaDe, deBase } from "../nucleo/biblioteca.js?v=0.9.3";
import { nuevoId, revisarDesde, cambiarNombre, sinFechaRara } from "../nucleo/edicion.js?v=0.9.3";
import { idPropio, cuenta } from "../nucleo/estado.js?v=0.9.3";
import { normal } from "../comun/texto.js?v=0.9.3";

// La ficha de la biblioteca con lo que trae la del plan que se abre. Un campo de aquí se queda si es distinto del que
// llevaba la versión anterior del plan (antes): se ha cambiado después. Lo que el plan no trae, no se quita.
function deSuFicha(id, mia, suya, antes) {
  const intacto = k => !mia[k] || JSON.stringify(mia[k]) === JSON.stringify(antes?.[k]) || k === "n" && mia.n === deBase(id)?.n;
  const trae = ["n", "reg", "nota", "vid", "alt"].filter(k => suya[k] !== undefined && intacto(k));
  return { ...mia, ...Object.fromEntries(trae.map(k => [k, suya[k]])) };
}

// almacen: localStorage (o uno falso en los tests). alFallar: si no se puede guardar (navegador lleno o bloqueado).
export function datosLibre(almacen, clave, alFallar) {
  let visto;   // lo último que se leyó o se guardó: si cambia, lo ha guardado otra ventana
  let datos = leer(), prov, bibDe, bibCache;

  function leer() {
    const texto = visto = almacen.getItem(clave);
    if (texto) {
      try { return JSON.parse(texto); }
      catch { almacen.setItem(`${clave}-rescate-${Date.now()}`, texto); }   // no se pisa: queda para recuperarlo a mano
    }
    return { id: nuevoId(), biblioteca: {}, borrador: null, enviado: null };
  }
  function guardar(d) {
    datos = d;
    const texto = JSON.stringify(d);
    try { almacen.setItem(clave, texto); visto = texto; } catch { alFallar(); }
  }

  return {
    // Lo que ha guardado otra ventana, o su borrado. true si había algo nuevo.
    releer: () => {
      if (almacen.getItem(clave) === visto) return false;
      prov = null;
      datos = leer();
      return true;
    },
    id: () => datos.id,
    fichas: () => (bibDe === datos.biblioteca ? bibCache : (bibCache = conBase((bibDe = datos.biblioteca)))),
    guardarFicha: (id, f) => guardar({ ...datos, biblioteca: ponerFicha(datos.biblioteca, id, f) }),
    // Ficha propia nueva, con el id sacado del nombre (ADR 0011, 0067). Un nombre igual (o de base, o un sinónimo) es
    // el mismo ejercicio: se usa ese y vuelve a la biblioteca si estaba oculto. Devuelve { id }, { id, ya: true },
    // { vacio: true } (nombre sin letras ni números) o { choque: nombre } (el id es de una propia que cambió de nombre).
    nuevaFicha: ficha => {
      const bib = conBase(datos.biblioteca), n = normal(ficha.n ?? "");
      const id = entradaDe(n)?.id ?? Object.keys(bib).find(k => !bib[k].base && normal(bib[k].n ?? "") === n) ?? idPropio(n);
      if (!id) return { vacio: true };
      const f = bib[id];
      if (!f) { guardar({ ...datos, biblioteca: ponerFicha(datos.biblioteca, id, ficha) }); return { id }; }
      if (!f.base && normal(f.n ?? "") !== n) return { choque: f.n };
      if (f.oculta) { const { oculta, ...resto } = f; guardar({ ...datos, biblioteca: ponerFicha(datos.biblioteca, id, resto) }); }
      return { id, ya: true };
    },
    // Sin borrador guardado: la revisión siguiente del último generado, o un plan vacío. El mismo objeto hasta que
    // cambie: prov, que se vacía con cada cambio del borrador o del enviado.
    borrador: () => (prov ??= sinFechaRara(datos.borrador ?? (datos.enviado ? revisarDesde(datos.enviado)
      : cambiarNombre({ v: 1, id: datos.id, rev: 1, pautas: [], pesos: {}, dias: [] }, "", "")))),
    guardarBorrador: b => { prov = null; guardar({ ...datos, borrador: b }); },
    enviado: () => datos.enviado,
    generado: plan => { prov = null; guardar({ ...datos, borrador: null, enviado: plan }); },
    descartable: () => !!datos.borrador,
    descartar: () => { prov = null; guardar({ ...datos, borrador: null }); },
    // Nada que se perdería al sustituirlo: ni plan, ni borrador, ni cambios en la biblioteca.
    vacio: () => !datos.enviado && !datos.borrador && !Object.keys(datos.biblioteca).length,
    // Abre un plan (de su archivo o enlace, ya leído): pasa a ser el último generado, con su id (el móvil sigue con su
    // historial), y el borrador, su revisión siguiente. Sus ejercicios van a la biblioteca, también lo que cambian a los
    // de base (deSuFicha). deLaApp: es el que tiene la app de este móvil.
    abrirPlan: (plan, deLaApp = false) => {
      const bib = conBase(datos.biblioteca), antes = datos.enviado?.id === plan.id ? datos.enviado.fichas : {};
      const biblioteca = Object.entries(plan.fichas)
        .reduce((b, [id, f]) => ponerFicha(b, id, bib[id] ? deSuFicha(id, bib[id], f, antes[id]) : f), datos.biblioteca);
      prov = null;
      guardar({ ...datos, id: plan.id, biblioteca, borrador: null, enviado: plan, ...(deLaApp && { enApp: plan }) });
    },
    // El último plan que compartieron el editor y la app de este móvil, para saber si el que tiene ella ya se ha visto
    // (entrenar.js, ADR 0104).
    enApp: () => datos.enApp ?? null,
    compartido: plan => guardar({ ...datos, enApp: plan }),
    // Copia del editor (archivo.js: exportarPersonal y leerPersonal): todo lo guardado, y abrirla lo sustituye, salvo
    // el historial del móvil si ella no trae (va aparte del plan: ADR 0071; vacio() no lo cuenta).
    copia: () => datos,
    abrirCopia: d => { prov = null; guardar({ ...(datos.movil && { movil: datos.movil }), ...d }); },
    // Historial del móvil (ADR 0071): de su copia (estado de la app y su fecha), las sesiones entrenadas y el nombre de
    // lo hecho en lugar de otro. Aparte del plan: abrir un plan lo conserva; otra copia del móvil lo sustituye.
    movil: () => datos.movil ?? null,
    importarMovil: (estado, fecha) => {
      const registros = estado.registros.filter(cuenta);
      const nombre = id => estado.plan?.fichas[id]?.n ?? estado.propios?.[id]?.n ?? estado.nombres?.[id];
      const nombres = Object.fromEntries(registros.filter(r => r.por && nombre(r.por)).map(r => [r.por, nombre(r.por)]));
      guardar({ ...datos, movil: { fecha, registros, nombres } });
      return registros.length;
    },
    quitarMovil: () => { const { movil, ...resto } = datos; guardar(resto); },
  };
}
