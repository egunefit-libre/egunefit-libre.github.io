# 0093. «Me duele, paro» cierra el ejercicio del día

Estado: aceptada · Fecha: 2026-11-18 · Decide: mantenedor

## Contexto
Parar por dolor no es lo mismo que dejarse series sin hacer, y al revisar el plan conviene distinguirlo.

## Decisión
- Un botón en cada ejercicio guarda `dolor: true` en el registro. El ejercicio cuenta como hecho ese día y el resto del
  entreno sigue.
- Lleva a la anotación, con «¿Dónde y cómo te duele?», y recuerda la nota del plan. La anotación es opcional y el aviso
  se puede quitar.
- Se ve como «paró por dolor» en la lista del día, las últimas sesiones, el historial, la gráfica y la tabla CSV.

## Consecuencias
Un registro con dolor cuenta como día entrenado aunque no tenga series (`cuenta`, en `libre/nucleo/estado.js`). Como lo
demás, se queda en el móvil de quien entrena (0026): la app no avisa a nadie.
