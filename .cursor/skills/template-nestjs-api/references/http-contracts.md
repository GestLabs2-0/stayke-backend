# HTTP Contracts Guide

## 1) Diseno REST

- `GET /users`
- `GET /users/:id`
- `POST /users`
- `PUT /users/:id`
- `PATCH /users/:id`
- `DELETE /users/:id`

Evitar endpoints verb-based como `/getUsers` o `/createUser`.

## 2) DTOs y validacion

- Definir DTOs por caso de uso (`CreateXDto`, `UpdateXDto`, filtros).
- Validar tipos, rangos y formatos en entrada.
- Mantener mensajes de error claros para cliente.

## 3) Paginacion, filtros y sorting

- Paginacion por `page`/`limit`.
- Limitar `limit` maximo para prevenir abuso.
- Filtros y orden declarativos en query params.

## 4) Versionado

Opciones recomendadas:

- URL versioning: `/v1/users`, `/v2/users`.
- Versioning de NestJS (`VersioningType`) en bootstrap/controlador.

Elegir una y aplicarla de forma consistente.

## 5) OpenAPI/Swagger

- Etiquetar controladores con `@ApiTags`.
- Documentar operaciones con `@ApiOperation`.
- Declarar respuestas y errores esperados con `@ApiResponse`.
- Definir auth (`@ApiBearerAuth`) en endpoints protegidos.

## 6) Formato de errores

Mantener una envoltura uniforme:

```json
{
	"error": {
		"code": "VALIDATION_ERROR",
		"message": "Validation failed",
		"details": [],
		"timestamp": "2026-01-01T00:00:00.000Z",
		"path": "/users"
	}
}
```

## 7) Checklist rapido

- Contrato request/response definido antes de codificar.
- DTOs y validaciones implementadas.
- Swagger actualizado.
- Errores coherentes con estándar del proyecto.
