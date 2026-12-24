# 0030. Vista previa del editor con la app real (`?vista`)

Estado: aceptada · Fecha: 2026-11-19 · Decide: mantenedor

## Contexto
Quien prepara el plan debe verlo como lo verá quien entrena, sin crear datos en ningún móvil.

## Decisión
El editor abre la app real con `?vista`: no lee ni guarda nada, empieza de cero con cada `#`, sin el paso de instalar
del iPhone y con la franja «Vista previa: no se guarda nada». La ventana se abre antes de comprimir (Safari bloquea las
que se abren tras un `await`). Un plan enviado se ve igual (`?vista=enviado`, solo lectura).

## Consecuencias
`?vista` va primero a la red en el service worker, para ver lo publicado (0038).
