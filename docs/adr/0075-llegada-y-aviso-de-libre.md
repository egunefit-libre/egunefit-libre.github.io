# 0075. Llegada de Libre sin plan y aviso de responsabilidad

Estado: aceptada · Fecha: 2026-12-18 · Decide: mantenedor

## Contexto
En Libre el plan lo monta la propia persona en el editor del PC, pero la app sin plan (E1) decía «Te lo envían como
un enlace por WhatsApp o correo», y el enlace incompleto (E2), «pide que te lo reenvíen». Además, quien entrena sin
profesional necesita saber que la app no lo sustituye.

## Decisión
- Dos ganchos más en `arrancar()` (0074): `llegada` (cómo llega el plan, en E1) y `reenviar` (las líneas de
  «Qué puedes hacer» de E2). Los textos de otras apps van en su propio módulo.
- Libre: «Monta tu plan en el ordenador, en <dirección del editor>», con pasos de QR o enlace; la dirección es
  `../editor/` respecto a la app, así vale esté donde esté publicada.
- Aviso, gancho opcional `aviso`: una línea fija en E1 sin plan y en C1, y la sección «Entrenar por tu cuenta» al
  principio de la privacidad, sin casilla de aceptar. Texto: «EguneFit Libre no sustituye a un profesional. Si tienes
  una lesión o dudas, consulta antes; entrenas bajo tu responsabilidad.»

## Consecuencias
El texto del aviso se mantiene salvo decisión nueva.
