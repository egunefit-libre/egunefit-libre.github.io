# 0022. Un editor de Libre mínimo en los tests

Estado: aceptada · Fecha: 2026-12-17 · Decide: mantenedor

## Contexto
Los módulos de `libre/editor/` tocan el DOM al importarse (`armazon.js` lee `#ed` y `matchMedia`, `generar.js`
`location`, `movil.js` `innerHeight`) y leen la biblioteca del almacén, así que lo puro del plan no tenía tests.
Además, `columnasDe` (`plan.js`), `resumen` y `descanso` (`movil.js`) no se exportaban.

## Decisión
- `test/editor-minimo.js` pone un DOM falso de pocas líneas en `globalThis`, importa los módulos con
  `await import` (con el mismo `?v=` que usan entre sí, para que `almacen` sea uno solo) y monta con `ponerAlmacen` un
  almacén en memoria con la interfaz de `estado.js`, sin los opcionales. Sin jsdom ni dependencias nuevas.
- `columnasDe`, `resumen` y `descanso` se exportan: solo la palabra `export`, sin cambiar lo que hacen.
- Tests en `test/editor.test.js`: `marcaCambio`, `quitadosDelEnviado`, `diaNuevo`, `columnasDe`, `entradaDe`,
  `resumen` y `descanso`.

## Consecuencias
- La costura de `estado.js` queda probada con un almacén en memoria, distinto del de cualquier app.
- Si un módulo del editor toca algo nuevo del navegador al importarse, el DOM falso necesita una línea más.
- Rarezas vistas, sin tocar: `entradaDe` lanza si `reg` no es `srp`, `t` ni `chk` o si la ficha no existe, mientras
  que `columnasDe` toma una ficha desconocida como `srp`; `resumen` muestra «descanso 0:00» con `des` 0.
