# 0019. Pantallas del plan en `libre/editor/`, ampliables por quien monta el editor

Estado: aceptada · Fecha: 2026-12-17 · Decide: mantenedor

## Contexto
Las pantallas de editar el plan (PC y móvil) sirven a más de un editor (0009), y cada uno puede tener además las suyas.

## Decisión
- `libre/editor/biblioteca.js`, `plan.js`, `generar.js` y `movil.js`, repartidos según las dependencias entre sus
  funciones. Quien monta el editor las amplía sin tocarlas: `pantBiblioteca(extra)` y, en el móvil, `Object.assign` a
  `m`, `PANT`, `PADRE`, `acc` y `cam`, y `SECCIONES.push`.
- Sin ciclos: quien monta el editor importa estas pantallas, nunca al revés.
- Hay acciones que las pantallas pintan y define quien monta el editor: `descartar` y `volverEditar`.
- `nombreDe`, `cambiarNombre` y `nombreCompleto` van en `libre/nucleo/edicion.js`; `REG_HOJA`, los topes y
  `segundosDe`, en `libre/nucleo/biblioteca.js`.

## Consecuencias
- Un editor que no defina esas acciones falla al tocar su botón.
- Los textos que cambian de un editor a otro tampoco van en las pantallas (0087).
