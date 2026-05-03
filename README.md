# Stayke Backend

Bienvenido al Backend de la plataforma de Stayke. Este código sirve como la capa híbrida "off-chain" de un ecosistema descentralizado alojado en Solana, cuya principal función proveer la información estática pesada y unificar los IDs y comprobantes que dictamina la blockchain sobre reputación de los participantes.

## 📦 Paquetes y Aplicaciones Disponibles

Este repositorio es un monorepo administrado por `pnpm` que contiene la API principal y paquetes autogenerados de nuestros contratos inteligentes.

- **`apps/api`**: Servidor/Backend principal construido con Express.js, TypeScript y TypeORM para interactuar con la base de datos Postgres y enviar transacciones a la blockchain.
- **`packages/stayke_config`**: Cliente autogenerado para el contrato inteligente de configuración.
- **`packages/stayke_core`**: Cliente autogenerado para el contrato inteligente base y perfiles.
- **`packages/stayke_disputes`**: Cliente autogenerado para el contrato inteligente de disputas.
- **`packages/stayke_escrow`**: Cliente autogenerado para el contrato inteligente de escrow y reservas (fideicomisos).
- **`packages/stayke_treasury`**: Cliente autogenerado para el contrato inteligente de tesorería y depósitos bond.

## 🚀 Comandos de Ejecución

Desde la raíz del repositorio, puedes ejecutar comandos dentro de cualquier paquete usando banderas de flitro: `pnpm --filter <paquete> <comando>`. En específico para **`apps/api`** tenemos varios comandos de ejecución principal definidos en el `package.json`:

- `pnpm --filter api dev`: Inicia el servidor de desarrollo usando `tsx` con environment files cargados y recarga en vivo de módulos (hot-reload).
- `pnpm --filter api start`: Ejecuta el código productivo compilado alojoado en `dist/`.
- `pnpm --filter api build`: Compila el código fuente escrito en TypeScript utilizando nuestra configuración de `tsc`.
- `pnpm --filter api lint`: Ejecuta el analizador sintáctico para garantizar las buenas practicas estándar con ESLint.
- `pnpm --filter api format`: Formatea el estilo de código para igualarlo con ayuda de Prettier.
- `pnpm --filter api migrate`: Ejecuta los scripts de migración de esquema de la base de datos bajo la tutela de TypeORM y Postgres.
- `pnpm --filter api build:client`: Comando root enfocado a regenerar el binding de cliente con base a los IDLs de los Smart Contracts.

## 🔌 Features de la API (Características de la API)

El principio arquitectónico de Stayke establece que **el backend no duplica la lógica validada on-chain**. Su encargo restringe a guardar información que no le incumbe a un Smart Contract (tales como imágenes, reviews extensos, chats o estados KYC) y mapear una base de "PDAs" conectados en todo momento.

### ✅ Disponibles (Desarrollados)

Actualmente, la sección implementada va de la mano de los manejos de perfiles de usuario y gestión técnica de proveedores de identidades:

- **`POST /register`**: Registra un nuevo usuario en la base de datos alojando llaves vitales como la wallet proveniente del Privy SDK y sus Program Derived Addresses (Identity PDA, UserProfile PDA, Reputation PDA).
- **`GET /:address`**: Obtiene la información alojada en Postgres del perfil del usuario, utilizando su llave pública para las búsquedas.
- **`POST /didit-session`**: Contacta al tercero y genera el flujo con una URL para inicializar la validación de KYC por documento al usuario solicitante.
- **`POST /didit-webhook`**: Webhook pasivo que provee un callback a la plataforma de suma de datos (Didit). Actualiza el estado de verificación del usuario con base a los vendors.

### ⏳ Faltantes por Desarrollar

Conociendo la visión descrita en `stayke-db-schema.md` y `stayke-project-details.md`, nuestra API tiene como proyecciones realizar los siguientes desarrollos técnicos y features:

1. **Módulo de Propiedades (`properties`)**: Creación de un Listing, alojamiento y enrutador de imágenes (`property_images`), facilidades (`property_amenities`) y sincronización del "content hash" con la red para evitar falsa publicidad / edición en media reserva.
2. **Mantenimientos Escrow y Reservaciones (`bookings`)**: Orquestar el flujo end-to-end de un `booking_pda`. Generación del fee y creación off-chain de perfiles de huéspedes a host y sus estadías.
3. **Manejos de Depósitos Iniciales (`user_deposits`)**: Trackeo pasivo de la interacción entre Stayke y Kamino Lending vaults (Saber y alertar el mínimo bond necesario, balance activo liquidable por slashes, etc).
4. **Módulo de Reseñas (`reviews`)**: Guardado bidireccional del texto puro que el host reporta al finalizar una estadía.
5. **Sistema de Mensajería In-App (`conversations` / `messages`)**: Módulo de mensajería (probablemente WebSockets o polling) para poner en contacto al Guest sin revelar sus formas de redes de contacto web2.
6. **Resolución de Disputas (`disputes`)**: Upload de evidencias externas (archivos e imágenes de daños), y rutas de apelación/resolver designados en el esquema de base de datos.

## 🔄 Flujos en los APIs (Explicación)

De los Features disponibles hay dos grandes flujos a destacar:

### 1. El Flujo de Creación de Perfiles (Registro)

1. El usuario sin requerir firma manual interactúa en Frontend a través de la integración de Privy. Ésta oculta en background un wallet provider de la red local.
2. Una vez que el usuario sube sus datos básicos en el formulario, el cliente de Solana ejecuta y calcula 3 PDAs de registro usando su Document Hash Normalizado y la address de su wallet como seeds únicos.
3. El frontend envía la data básica cruda más esos IDs (User Address e PDAs cifrados calculados) al API al path `POST /users/register`.
4. El backend almacena sus referenciales en Postgres. Las wallets o llaves públicas son en el fin último la foreign key universal para leer el estado del usuario; el API devuelve el estatus de éxito.

### 2. El Flujo de Verificación KYC

1. Al querer operar un hospedaje o aplicar reserva, un usuario que se ha "logueado", mandará una solicitud protegida mediante `authMiddleware` con destino a `POST /users/didit-session`.
2. El request viaja hacia el proxy provisto por Didit Client solicitándole un User Workflow único por `jti`. Se devuelve una URL cifrada (`session url`) a nuestra app. El huésped realiza subidas de DNI y live selfies por esa URL de terceros.
3. Stayke recibe la notificación tiempo después a la ruta `POST /users/didit-webhook`, la cual corre un `VerifySignature` middleware de la firma generada por el vendor secret.
4. Un payload verídico puede resultar en estatus `Declined` (falsedad del documento) u `Approved` (Persona Real y con record limpio).
5. En caso de contar con estatus "Approved", la API hace un puente entre `GlobalSolanaService` hacia el nodo transaccional del Blockchain. Fija un freeze-update on-chain contra este `IdentityAccount`. Si el SDK indica triunfo de blockchain, entonces el perfil alojado se modifica usando TypeORM hacia `Verified`.
