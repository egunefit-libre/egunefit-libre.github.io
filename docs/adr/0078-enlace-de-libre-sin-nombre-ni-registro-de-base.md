# 0078. Enlace de Libre sin nombre ni registro de las fichas de base

Estado: aceptada · Fecha: 2026-12-18 · Decide: mantenedor

## Contexto
El enlace llevaba `n` y `reg` de las fichas de base aunque la app los completa (`completarBase`): solo los necesitan
apps instaladas antes de que existiera esa función, y Libre no tiene ninguna. En Libre casi todas las fichas salen de la
base, y el enlace va también en un QR.

## Decisión
- `planParaEnviar(plan, { completo })`: por defecto, las fichas de base salen sin `reg` y sin `n`; `n` solo si es un
  nombre propio (distinto del de la base). Con `completo`, van enteras.
- Un editor que envíe a apps viejas pide el enlace entero con `almacen.enlaceCompleto` (opcional). Libre no lo define.
- El archivo `.plan` va siempre completo: el tamaño no importa y lo abre cualquier app.

## Consecuencias
Medido con `aEnlace` y el QR de corrección L: un plan de 7 fichas, todas de base, pasa de 742 a 638 caracteres (QR de 93
a 89 módulos); uno de 3 días con 6 de base, de 793 a 555 (QR de 97 a 85). Ahorra unos 13 caracteres por ficha de base.
