# 0072. Sinónimos al añadir un ejercicio al plan

Estado: aceptada · Fecha: 2026-12-18 · Decide: mantenedor

## Contexto
Los ejercicios de base tienen sinónimos (`sin` en `BIBLIOTECA`) y `nuevaFicha` ya da el de base cuando el nombre
nuevo es uno de ellos (0067). Pero el buscador de «añadir al plan» solo miraba el nombre: «sentadilla copa» no
encontraba «Sentadilla goblet», ofrecía «+ Crear», y crear añadía otra vez el de base aunque ya estuviera en el día.

## Decisión
- Al añadir al plan (PC y móvil), un ejercicio de base sale también si uno de sus sinónimos contiene el texto
  (`porSinonimo` del núcleo). En la biblioteca, la búsqueda sigue siendo solo por nombre.
- «+ Crear» no se ofrece si el texto es el nombre o un sinónimo exacto de un ejercicio de base (`hayIgual`).
- El código está en `libre/`: vale para cualquier editor que use estas pantallas.

## Consecuencias
- Un sinónimo no puede usarse para crear un ejercicio propio con ese nombre: siempre lleva al de base.
