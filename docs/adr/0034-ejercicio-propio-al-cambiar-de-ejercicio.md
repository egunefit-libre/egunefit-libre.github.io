# 0034. Cambiar de ejercicio: alternativas y ejercicio propio

Estado: aceptada · Fecha: 2026-11-24 · Decide: mantenedor

## Contexto
Las alternativas que pone quien prepara el plan son ejemplos y no sirven a todos; pero un ejercicio libre puede partir
el historial.

## Decisión
- El cambio de hoy va en el registro (`por`); «Fijo» lo guarda en `cambios` y sobrevive a un plan nuevo mientras siga
  el del plan. Una alternativa hecha registra con el id del ejercicio del plan y guarda el peso en la alternativa.
- «U otro ejercicio»: nombre libre (40 caracteres) en `estado.propios[id]` con id `c-` + nombre normalizado
  (`idPropio`: el mismo nombre sigue el mismo historial y peso; si viene de la biblioteca, su id fijo, 0049).
- Un propio sustituye a un solo ejercicio del plan: si el nombre ya es el de otro que sigue en el plan, se avisa y no
  se pisa; si ese salió del plan, pasa al nuevo.
- Las casillas cambian solo a otras casillas y lo demás a lo que no lo es: un ejercicio con peso cambiado por una
  casilla quedaría sin C4 y sin forma de deshacerlo.
- Un cambio sin series ni «hecho» no cuenta como sesión.

## Consecuencias
Si después llega en el plan una alternativa con el nombre de un propio, no sale duplicada en C4.
