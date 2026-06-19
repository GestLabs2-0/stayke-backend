# Hexagonal Architecture — Plan de aplicación a stayke-backend

> Guardado el 2026-06-18. Punto de retomada para la migración a arquitectura hexagonal.

## Conceptos clave

| Concepto | Definición |
|---|---|
| **Puerto** | Interface. Define QUÉ no CÓMO |
| **Driver** | Entrada al hexágono. Lo implementa el hexágono |
| **Driven** | Salida del hexágono. Lo implementa un adaptador |
| **Adaptador driver** | Traduce protocolo externo → llamada al hexágono |
| **Adaptador driven** | Implementa el puerto de salida con tecnología concreta |
| **Composition Root** | Construye de adentro hacia afuera: drivens → hexágono → drivers |
| **Proxy** | Adaptador driver que delega sin traducir (logging, caché, control) |

- La **lógica de negocio** (reglas, validaciones) vive en el hexágono.
- La **tecnología** (HTTP, base de datos, frameworks) vive en los adaptadores.

## Estructura acordada

```
src/users/
├── ports/
│   ├── drivers/       ← puertos de entrada (ForManagingUsers)
│   └── drivens/       ← puertos de salida (ForUsersRepo)
├── adapters/
│   ├── drivers/       ← adaptadores driver (proxy, controller)
│   └── drivens/       ← adaptadores driven (TypeORM, stubs)
├── app/
│   ├── schemas/       ← DTOs puros del dominio
│   ├── users-hexagon.ts
│   ├── composition-root.ts
│   └── users-hexagon.test.ts
```

## Orden de implementación

1. Crear estructura de carpetas
2. Definir puertos (interfaces)
3. Implementar el hexágono (`users-hexagon.ts`)
4. Implementar adaptadores driven (TypeORM)
5. Implementar adaptadores driver (controller, proxy)
6. Composition root
7. Tests
8. Conectar con NestJS module
9. Mantener compatibilidad con el módulo legacy mientras se migra

## Próximo paso

Arrancar con el flujo de **UsersStayke** (`createNewUser` o `editUser`).
