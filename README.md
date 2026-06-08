# Stayke Backend

Bienvenido al Backend de la plataforma de Stayke. Este código sirve como la capa híbrida "off-chain" de un ecosistema descentralizado alojado en Solana, cuya principal función proveer la información estática pesada y unificar los IDs y comprobantes que dictamina la blockchain sobre reputación de los participantes.

### ⏳ Faltantes por Desarrollar

Conociendo la visión descrita en [stayke-db-schema.md](./docs/stayke-db-schema.md) y [stayke-project-details.md](./docs/stayke-project-details.md), nuestra API tiene como proyecciones realizar los siguientes desarrollos técnicos y features:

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
