# 0103. En iPhone, instalar antes de empezar un plan

Estado: aceptada · Fecha: 2026-12-24 · Decide: mantenedor

## Contexto
En iPhone, Safari y la app instalada no comparten datos, y Safari puede borrar los de una web tras unos días sin abrirla.
La app ya enseña cómo instalarla cuando llega un plan por su enlace. Con el editor en el móvil (0085) se puede empezar sin
ningún enlace: el plan se montaría en Safari y no estaría en la app instalada.

## Decisión
- En Safari sin instalar, el editor del móvil pide instalar antes de empezar, y la app enseña los pasos también sin plan.
- Solo si no hay nada que perder: ni en la app ni en el editor. Unos datos ilegibles cuentan como datos.
- Se instala desde la app y con la dirección sin `#`: el icono abre siempre la dirección con la que se instaló (0024).
- «Seguir en Safari» está en los dos, y tocarlo en uno lo calla en el otro hasta cerrar la pestaña.

## Consecuencias
- En un iPad con la pantalla ancha sale el editor de ordenador, que no lo pide; la app, sí.
- Sin comprobar en un iPhone de verdad: hace falta una dirección HTTPS.

## Descartado
- Instalar desde el editor: el icono abriría el editor y no la app de entrenar (0090).
- Recordar «Seguir en Safari» para siempre: Safari puede borrar los datos, y conviene volver a avisar.
