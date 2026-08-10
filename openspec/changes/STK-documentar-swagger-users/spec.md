# STK — Documentar API de Users con Swagger

## Problem Statement

El controller `UserController` no tiene decoradores de Swagger. Las rutas `POST /Users`, `GET /Users` y `PUT /Users/:owner` no aparecen documentadas en `/docs`. Quien consuma la API no sabe qué esperar ni qué envía.

## Acceptance Criteria

- [ ] `@ApiTags('Users')` en el controller
- [ ] Cada endpoint tiene `@ApiOperation` con summary y description
- [ ] Cada endpoint tiene `@ApiResponse` con status, description y type que refleja la respuesta real (`{ success, data, message }`)
- [ ] `GET /Users` documenta `@ApiQuery` para `limit` y `offset`
- [ ] `PUT /Users/:owner` documenta `@ApiParam` para `owner`
- [ ] Errores documentados con los decoradores existentes (`ApiErrorsWithNotFound`, `ApiErrorsWithConflict`)
- [ ] DTOs de respuesta para Swagger creados en `src/usersService/app/schemas/userSwagger.schema.ts`
- [ ] `yarn build` compila sin errores

## Non-goals

- No cambiar la lógica de negocio del hexágono
- No modificar la estructura de respuesta real (solo documentarla)
- No migrar el módulo legacy de users
