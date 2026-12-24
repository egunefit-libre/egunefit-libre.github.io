# 0023. App sin compilación ni recursos de terceros

Estado: aceptada (el escapado con `esc()`, sustituido por 0083; lo que se publica, por 1000) · Fecha: 2026-11-18 · Decide: mantenedor

## Contexto
La app es una PWA estática que debe abrir sin red y sin depender de servicios ajenos.

## Decisión
- Sin empaquetador: módulos ES que se sirven tal cual.
- Fuentes (Barlow y Barlow Condensed, woff2 solo latín, con su licencia OFL) dentro de la app; nada cargado de terceros.
- Una librería solo la carga quien la usa (p. ej. la del QR, el editor; 0069).
- Lo que se publica es `web/`; tests y `package.json` quedan fuera.

## Consecuencias
Lo no activado no se descarga (base de 0009). Una librería nueva exige decidir antes dónde se carga.
