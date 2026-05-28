---
name: template-nestjs-core
description: Define convenciones base del template NestJS (stack, scripts, estructura modular, configuración y testing). Usar cuando la tarea toque setup, módulos, configuración, ejecución de comandos del repo o pruebas.
---

# Template NestJS Core

Skill base para trabajo técnico en este template. Prioriza consistencia con el repo real sobre recetas genéricas.

## Que cubre

- Stack operativo del template (Node, Yarn, Nest, TypeORM, Vitest).
- Convenciones de estructura modular NestJS.
- Configuración (`ConfigModule`/`ConfigService`) y wiring de `AppModule`.
- Uso de scripts del proyecto para build, lint y tests.
- Checklist de validación técnica antes de cerrar cambios.

## Que no cubre

- No define contratos HTTP en detalle (usar `template-nestjs-api`).
- No define política procedural estricta de migraciones/scaffolding (usar `template-nestjs-rules`).

## Fuente de verdad del stack

Antes de proponer cambios, validar contra archivos del repo:

1. `package.json` (scripts y package manager).
2. `src/app.module.ts` (imports globales, pipes, DB config).
3. `src/main.ts` (bootstrap, Swagger, startup).

Si hay contradicción entre conocimiento general y repo, manda el repo.

## Convenciones operativas

- Package manager: usar `yarn`.
- Tests: usar `vitest` mediante scripts del repo.
- Lint/build: usar scripts definidos en `package.json`, no comandos inventados.
- Mantener patrones NestJS por módulo de feature (module/service/controller/dto/entities).

## Flujo recomendado

1. Descubrir cómo está hoy (leer módulos, scripts y config).
2. Diseñar cambio mínimo compatible con patrón actual.
3. Ejecutar validaciones del repo:
   - `yarn lint`
   - `yarn lint:fix`
   - `yarn test:unit`
   - `yarn test:e2e` (si aplica)
   - `yarn build`

## Configuración y entorno

- En código Nest, preferir `ConfigService` sobre acceso directo a `process.env`.
- Mantener `ConfigModule.forRoot({ isGlobal: true })` como patrón base.
- Tratar secretos y `.env` como configuración externa, nunca hardcodeada.

## Estructura de módulos

- Cada feature encapsula su lógica en su módulo.
- `AppModule` orquesta imports y providers globales.
- Evitar acoplar reglas de API dentro de servicios de infraestructura.

## Recursos adicionales

- Para detalle de comandos/políticas: [stack-conventions.md](references/stack-conventions.md)
