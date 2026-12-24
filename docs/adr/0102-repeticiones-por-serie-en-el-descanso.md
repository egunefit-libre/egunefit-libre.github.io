# 0102. Las repeticiones de cada serie se anotan en la barra de descanso

Estado: aceptada · Fecha: 2026-12-24 · Decide: mantenedor

## Contexto
El registro guarda unas repeticiones por ejercicio y día (0036): quien hace 10, 10 y 8 no puede decirlo. Anotarlo por
serie es útil, pero la tarjeta del ejercicio no puede crecer, porque la lista del día se recorre entrenando.

## Decisión
- Al marcar una serie, la barra de descanso que ya sale abajo lleva una fila más: «Repeticiones, serie 2», con − y + y las
  previstas puestas. Quien las cumple no toca nada.
- La tarjeta mide lo mismo. Solo si alguna serie difiere de lo previsto, su línea de la pauta dice «Pauta 3 × 10 · hoy
  10, 8».
- En «Editar», una cuenta por serie en vez de una para todas, para corregir después.

## Consecuencias
- La barra tapa una fila más de la lista mientras se descansa.
- Obliga a guardar las repeticiones de cada serie. Cómo se guardan y se migran, su sitio en la copia y en la tabla CSV, y
  cuáles se rellenan el próximo día se deciden al construirlo; hasta entonces sigue valiendo 0036.

## Descartado
- En el propio círculo, restando una con cada toque: el gesto no se ve, y hoy tocar la última hecha la desmarca.
- Una línea al terminar el ejercicio: cada tarjeta terminada crece.
- Solo en «Editar»: hay que entrar y acordarse de cada serie.
