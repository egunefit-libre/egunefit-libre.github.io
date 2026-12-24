# 0052. Biblioteca de base sin copiar, con ocultar y sin zona

Estado: aceptada · Fecha: 2026-12-09 · Decide: mantenedor

## Contexto
El editor debía arrancar con los 114 de base (0049) sin meter 114 filas en los datos de cada editor.

## Decisión
- Los `b…` no se copian a la biblioteca guardada: ahí un id de base guarda solo lo que se le cambia
  (`{ n?, vid?, nota?, alt?, def?, oculta? }`); `conBase` da la biblioteca completa. Zona y registro son siempre los de
  la base. Las mejoras de la base llegan a todos.
- Ocultar en vez de Borrar, con «Deshacer» y «Ocultos (N)». Uno oculto o tapado va como `archivada`: los planes que ya
  lo llevan siguen generándose.
- Duplicadas: una propia viva con el nombre de una de base la tapa; con el nombre propio que se le puso a una de base,
  no. Crear una nueva con el nombre de base: no; renombrar una propia al de base: sí.
- La zona es opcional: los sin zona van al grupo «Sin zona», el último.
- El enlace puede mandar los `b…` con nombre y registro aunque la app los complete (`completarBase`), porque una app
  vieja los necesita (0078).

## Consecuencias
A uno de base se le puede poner vídeo, nota, alternativas, defecto o nombre propio, nunca zona ni registro.
