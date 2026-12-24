# 0016. El núcleo, en `libre/nucleo/`, sin pantallas ni datos de cada app

Estado: aceptada · Fecha: 2026-12-17 · Decide: mantenedor

## Contexto
Un solo `nucleo.js` mezclaba lo que comparten la app y el editor (formato, enlace, estado de quien entrena) con lo
propio de otras apps que lo usan.

## Decisión
- `libre/nucleo/`: `formato.js`, `enlace.js`, `archivo.js`, `estado.js`, `edicion.js`, `biblioteca.js`. Lo que solo
  necesita una app se queda en ella.
- `leerArchivo(texto, tipos, lectores)`: el núcleo lee el plan y las copias que conoce; para otro tipo, quien llama
  pasa su lector. `TIPOS` nombra también los que la app no abre, para que diga «No es un archivo de EguneFit» en vez de
  darlo por dañado.
- `APP = "plan-entreno"` es la marca de los archivos (0086).

## Consecuencias
- `revisarDesde` está en `edicion.js`, común a cualquier editor (0066).
- Node trata `formato.js` y `formato.js?v=…` como dos módulos: los tests importan con el mismo `?v=` que el código.
