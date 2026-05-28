# Stack Conventions (Template NestJS)

## Comandos base del repo

Usar exclusivamente scripts existentes en `package.json` cuando sea posible.

- Desarrollo: `yarn dev`
- Build: `yarn build`
- Lint: `yarn lint` / `yarn lint:fix`
- Unit tests: `yarn test:unit`
- E2E tests: `yarn test:e2e`
- Suite completa: `yarn test`

## NestJS CLI

Comandos validos para scaffolding:

- `nest g module <feature>`
- `nest g service <feature>`
- `nest g controller <feature>`
- `nest g resource <feature>`

Si el proyecto necesita un wrapper (ejemplo: `yarn nest ...`), usar la variante definida por el repo.

## Testing

- Framework: Vitest.
- Evitar recomendaciones basadas en Jest salvo que exista requerimiento explicito de migracion.
- Mantener nombres de archivos de test segun convencion del repo (`*.test.ts`).

## Configuracion

- Global config via `ConfigModule.forRoot`.
- Acceso a variables via `ConfigService` dentro de providers NestJS.
- `process.env` directo solo en contextos no inyectables o tooling externo.

## Practica de actualizacion

Cuando cambie el stack, actualizar este documento y `SKILL.md` de `template-nestjs-core` en el mismo PR.
