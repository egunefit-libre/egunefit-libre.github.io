# Decisiones (ADR)

Un archivo por decisión (Architecture Decision Record): qué se decidió, por qué y qué consecuencias tiene. La lista
de esta carpeta es el índice: el nombre de cada archivo dice la decisión. Buscar: `grep -ril "<tema>" docs/adr`.

Los números hasta el 0999 vienen de antes de abrir el repositorio y tienen huecos: los que faltan no son de esta app.
Los nuevos empiezan en el 1000. En los anteriores, `libre/` es hoy la raíz del repositorio.

## Cuándo se escribe uno
- Solo decisiones que no se deducen del código y que alguien podría querer revisar o deshacer: arquitectura, datos,
  seguridad o producto. Lo menor va al mensaje del commit o a un comentario.
- En el mismo cambio que la aplica.
- Un ADR describe; no lleva tareas.
- No se reescribe: si se cambia de idea, ADR nuevo con «Sustituye a NNNN», y en el viejo solo cambia el estado a
  «sustituida por NNNN».

## Plantilla
```markdown
# NNNN. Título

Estado: aceptada · Fecha: AAAA-MM-DD · Decide: mantenedor

## Contexto
Qué problema había y qué condicionaba la decisión.

## Decisión
Qué se eligió.

## Consecuencias
Qué se gana, qué se pierde y qué obliga a hacer.

## Descartado (opcional)
- Opción: por qué no.
```
