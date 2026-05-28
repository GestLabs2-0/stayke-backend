---
name: template-nestjs-rules
description: Define reglas procedurales y quality gates para este template NestJS. Usar cuando se generen componentes, se trabajen migraciones o se deba ejecutar una validacion final consistente.
---

# Template NestJS Rules

Reglas operativas para evitar drift en este template.

## Que cubre

- Política de generación de componentes NestJS.
- Política de migraciones TypeORM.
- Lista de verificación técnica antes de cerrar cambios.
- Anti-patrones que deben evitarse.

## Que no cubre

- No reemplaza convenciones de stack (`template-nestjs-core`).
- No reemplaza diseño de contrato HTTP (`template-nestjs-api`).

## 1) Generación de componentes

Preferir Nest CLI sobre creación manual de archivos:

- `nest g module <feature>`
- `nest g service <feature>`
- `nest g controller <feature>`
- `nest g resource <feature>`

Si se omiten specs auto-generados, justificarlo con la estrategia de tests del repo.

## 2) Política de migraciones (TypeORM)

La migraciones serán ejecutadas por el usuario que esté trabajando en el proyecto. Se debe incicar cuando requiera un cambio en la base de datos para que el usuario ejecute la migración.

## 3) Checklist de calidad

Ejecutar en este orden (ajustar según alcance):

1. `yarn lint`
2. `yarn lint:fix`
3. `yarn test:unit`
4. `yarn test:e2e` (si aplica)
5. `yarn build`

## 4) Anti-patrones

- Mezclar comandos de otro runtime/package manager sin validación del repo.
- Referenciar skills o archivos inexistentes.
- Duplicar reglas ya definidas en `core` o `api`.
- Aplicar reglas absolutas cuando el framework permite excepciones justificadas.

## 5) Criterio de cierre

Un cambio cumple este skill cuando:

- No introduce contradicciones con stack real.
- No rompe la arquitectura de responsabilidades entre skills.
- Deja trazabilidad clara de cualquier excepción aplicada.
