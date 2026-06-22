# STK — Documentar API de Users con Swagger — Design

## Trade-offs

| Opción | Pros | Contras |
|---|---|---|
| DTOs de Swagger en shared/ | Reutilizable para otros módulos | Mezcla dominio con docs |
| DTOs en usersService/app/schemas/ | Cerca del dominio, auto-contenido | No tan compartible |
| Usar `apiResponseSchema` existente | Ya existe en el proyecto | Usa `status` en vez de `success` (inconsistente con nuestra respuesta) |

**Decisión:** DTOs en `usersService/app/schemas/` con estructura `{ success, data, message }` para que coincida exactamente con lo que devuelve el controller.

## Estructura de archivos

```
src/usersService/
├── app/
│   └── schemas/
│       ├── User.ts                          ← existente
│       ├── CreateUser.ts                    ← existente
│       ├── EditUser.ts                      ← existente
│       ├── apiResponse.ts                   ← existente (nuestro tipo)
│       └── userSwagger.schema.ts            ← NUEVO: DTOs para Swagger
└── adapters/
    └── drivers/
        └── UserController.ts                ← MODIFICAR: agregar decoradores
```

## userSwagger.schema.ts

DTOs creados con `createZodDto` para que `@nestjs/swagger` pueda generar el schema OpenAPI:

- `UserResponseDto` — `{ success, data: User, message? }`
- `UserListResponseDto` — `{ success, data: User[] }`
- `UserCreatedResponseDto` — igual que UserResponse con message default
- `UserUpdatedResponseDto` — igual que UserResponse con message default

## Controller decorators

| Endpoint | Decorators |
|---|---|
| `POST /Users` | `@ApiOperation({ summary, description })`, `@ApiCreatedResponse({ type: UserCreatedResponseDto })`, `@ApiBody({ type: CreateUserDto })`, `ApiErrorsWithConflict()` |
| `GET /Users` | `@ApiOperation(...)`, `@ApiOkResponse({ type: UserListResponseDto })`, `@ApiQuery('limit')`, `@ApiQuery('offset')` |
| `PUT /Users/:owner` | `@ApiOperation(...)`, `@ApiOkResponse({ type: UserUpdatedResponseDto })`, `@ApiParam('owner')`, `ApiErrorsWithNotFound()`, `ApiErrorsWithConflict()` |
