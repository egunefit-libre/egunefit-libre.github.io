# Contribuir

Gracias por querer mejorar EguneFit Libre. El proyecto va en español: incidencias, código y documentos. Si no lo
hablas, escribe en inglés. *(Issues and pull requests in English are welcome.)*

## Avisar de un fallo o proponer una idea
Abre una incidencia (*issue*). Si es un fallo, di qué hiciste, qué esperabas, qué pasó, el dispositivo, el navegador y
la versión de la app.

Las incidencias son públicas: no pegues tu enlace, tu QR ni tus copias, porque llevan dentro tu plan o tu registro.
Mejor un plan inventado que repita el fallo.

**Fallos de seguridad:** no abras una incidencia. Usa el [aviso privado](https://github.com/egunefit-libre/egunefit-libre.github.io/security/advisories/new)
o escribe a egunefit@gmail.com, y da tiempo a arreglarlo antes de contarlo.

## Proponer un cambio
- Si es más que un arreglo pequeño, abre antes una incidencia y lo hablamos: así no trabajas en balde.
- Un cambio por *pull request*, con qué cambia y por qué.
- Si cambia el comportamiento, con su test. Si se nota al usarla, con su línea en `CHANGELOG.md`.
- Si toma una decisión que alguien podría querer revisar, con su ADR ([docs/adr/](docs/adr/README.md)).

## Arrancar y probar
Hace falta Node 24. No hay que instalar dependencias ni compilar.

```
npm run servir
npm test
```

`npm run servir` abre un servidor local; con los archivos abiertos directamente, los módulos no cargan. Estas dos
pruebas usan Chrome (su ruta, en la variable `CHROME`): datos maliciosos, que tarda un rato, y abrir sin conexión.

```
node test/probar-maliciosos.mjs
node test/probar-sw.mjs
```

## Lo que hay que respetar
- **Nada sale del dispositivo** si quien la usa no lo mueve: ni analítica, ni servidores, ni recursos de terceros.
- **Los planes y copias de antes se siguen abriendo.** Las muestras de `test/fixtures/` no se cambian.
- **Todo dato de fuera es dudoso:** se valida al leerlo, y el HTML se pinta con las plantillas que escapan
  (`comun/html.js`).
- **Sin compilación y sin dependencias nuevas** sin hablarlo antes.
- Vídeos, textos e imágenes, solo si son tuyos o su licencia lo permite.

## Licencia de lo que aportas
Lo que aportes queda bajo la misma licencia [MIT](LICENSE), y no hay que firmar nada. Esa licencia permite cualquier
uso, también comercial: EguneFit Pro, la versión para profesionales, usa este mismo código y llevará también tus
cambios.
