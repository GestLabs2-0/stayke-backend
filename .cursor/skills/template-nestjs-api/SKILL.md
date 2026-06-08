---
name: template-nestjs-api
description: Define estandares REST/OpenAPI para este template NestJS (versionado, DTOs, respuestas, errores, paginacion y seguridad). Usar cuando se disenen o modifiquen endpoints y contratos HTTP.
---

# Template NestJS API

Skill para diseño y evolución de contratos HTTP en este template.

## Que cubre

- Diseño REST de endpoints y recursos.
- Versionado de API en NestJS.
- DTOs y validación de entrada.
- Formato consistente de respuestas y errores.
- Documentación OpenAPI/Swagger.
- Paginación, filtros y ordenamiento.

## Que no cubre

- No define package manager, comandos de test o build (usar `template-nestjs-core`).
- No define políticas operativas de scaffolding/migraciones (usar `template-nestjs-rules`).

## Principios de contrato

- URLs orientadas a recursos (sustantivos, no verbos).
- Semántica HTTP consistente (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`).
- Códigos de estado correctos y predecibles.
- DTOs con validación en borde de entrada.
- Contratos explícitos y documentados en Swagger.

## Versionado

- Definir estrategia desde el inicio (por URL o por versioning de NestJS).
- Mantener compatibilidad hacia atrás cuando no sea cambio breaking.
- Documentar deprecaciones con ruta de migración.

## Estructura de respuesta recomendada

- Recurso único:
  - `{ data: {...}, meta: {...} }`
- Colecciones:
  - `{ data: [...], pagination: { page, limit, total, totalPages } }`
- Errores:
  - `{ error: { code, message, details?, timestamp, path } }`

## Seguridad de endpoints

- Proteger endpoints sensibles con guards.
- Declarar auth en Swagger cuando aplique.
- Validar y sanitizar entrada siempre.

## Flujo recomendado

1. Definir contrato (request/response/error) antes de implementar.
2. Modelar DTOs y validaciones.
3. Documentar endpoint con decoradores Swagger.
4. Verificar consistencia con endpoints existentes.

## Recursos adicionales

- Guía detallada: [http-contracts.md](references/http-contracts.md)
