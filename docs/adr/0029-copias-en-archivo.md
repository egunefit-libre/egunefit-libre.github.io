# 0029. Copia de la app en archivo

Estado: aceptada · Fecha: 2026-11-19 · Decide: mantenedor

## Contexto
Sin cuentas para quien entrena (0010, 0026), la copia en archivo es la única forma de cambiar de móvil o de recuperar
datos. La del editor, en 0070.

## Decisión
- La app exporta `copia-<data-claves>-AAAA-MM-DD.json` con el menú de compartir; si falla o no hay, descarga. En
  Android, Chrome no comparte `.json` (`NotAllowedError`): siempre descarga y avisa «Copia guardada en Descargas»
  (no se cambia el formato a `.txt`). Cancelar no cuenta como copia.
- `leerArchivo` solo acepta lo que toca; un archivo conocido que no toca es «archivo ajeno».
- Importar sustituye todo: con datos, pide confirmación con de quién, de qué fecha y cuántas sesiones tiene cada lado;
  la opción segura («Quedarme con lo mío») es la principal.
- Avisos en la app: en Ajustes a partir de 30 días; franja en C3 tras 5 días de entreno sin copia (`SIN_COPIA`),
  calculada al abrir; ✕ la calla otros 5.

## Consecuencias
Las preferencias del móvil (`<data-claves>-ajustes`, instalada) van fuera de la copia: son de cada móvil.
