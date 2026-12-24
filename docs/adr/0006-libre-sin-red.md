# 0006. Libre sin red

Estado: aceptada · Fecha: 2026-12-17 · Decide: mantenedor

## Contexto
Libre no necesita servidor: el plan viaja en el enlace y todo queda en el dispositivo. Un código malicioso colado en
una aportación podría mandar datos fuera.

## Decisión
CSP sin conexiones fuera del propio origen: `default-src 'self'`, sin abrir `connect-src` a nadie.

## Consecuencias
- Un código colado no puede mandar datos con peticiones a otro servidor. La CSP no impide abrir otra dirección: revisar
  lo que se aporta sigue haciendo falta.
- Nada en lo compartido depende de un servidor: el enlace corto lo pone la app que lo tenga (0074).
