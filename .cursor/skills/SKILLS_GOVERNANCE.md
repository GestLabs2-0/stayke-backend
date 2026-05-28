# Gobernanza de Skills para Template NestJS

Este documento define la arquitectura oficial y estable de skills para este repositorio.

## 1) Conjunto Canonico de Skills

### `template-nestjs-core`

- Fuente de verdad para convenciones de stack.
- Cubre package manager, scripts, composicion de app Nest, configuracion, testing y convenciones de modulos/archivos.
- No debe definir en profundidad contratos HTTP.

### `template-nestjs-api`

- Fuente de verdad para diseno de contratos API.
- Cubre versionado, validacion por DTOs, formato de respuestas/errores, paginacion/filtros/sorting y Swagger/OpenAPI.
- No debe redefinir reglas operativas del repositorio.

### `template-nestjs-rules`

- Guardrails operativos y checklists de ejecucion.
- Cubre politicas de scaffolding con CLI, migraciones, secuencia de verificacion y anti-patrones.
- Debe mantenerse conciso y referenciar `core`/`api` cuando corresponda.

## 2) Limites de Activacion

- Usar `template-nestjs-core` cuando la tarea toque setup del proyecto, wiring de modulos, scripts, configuracion o mecanica de testing.
- Usar `template-nestjs-api` cuando la tarea trate endpoints, DTOs, contratos request/response, OpenAPI o comportamiento de versionado.
- Usar `template-nestjs-rules` cuando la tarea implique cambios procedurales con riesgo de drift (scaffolding, migraciones, quality gate final).

## 3) Reglas de No Solapamiento

- Cada `SKILL.md` debe incluir una seccion explicita de "Que cubre / Que no cubre".
- `core` define convenciones de stack y ejecucion del repo.
- `api` define estandares de contrato HTTP.
- `rules` solo define politicas operativas y verificacion.

## 4) Normas de Mantenimiento

- Mantener cada `SKILL.md` por debajo de 500 lineas.
- Mantener referencias a un nivel de profundidad desde cada `SKILL.md`.
- No incluir referencias a archivos o skills inexistentes.
- Priorizar comandos reales del proyecto (`yarn` y scripts existentes).
- Validar cambios de guias de framework con documentacion oficial actual (Context7).

## 5) Criterio de Estabilidad

El set de skills se considera estable cuando:

- No hay contradicciones entre skills.
- Los limites de activacion son claros.
- Las reglas son ejecutables tal como esta configurado el template.
- La documentacion se mantiene breve, util y alineada al repositorio.
