# Variables de Entorno del Backend Stayke (API)

Este documento detalla las variables de entorno utilizadas en el módulo `apps/api` de la plataforma Stayke. Estas variables configuran el acceso a la base de datos, integraciones de terceros (Privy, Didit) y los nodos de Solana.

## Servidor

- **`PORT`**

  - **Uso:** Define el puerto en el cual el servidor Express escuchará las peticiones HTTP iniciales.
  - **Obligatoria:** Sí.
  - **Valor por defecto:** `3030` (sugerido).

- **`FRONTEND_URL`**
  - **Uso:** URL de origen del cliente (frontend) usada típicamente para configurar políticas de CORS y construir los enlaces de redirección o respuestas si fueran precisos.
  - **Obligatoria:** Sí.
  - **Valor por defecto:** `http://localhost:3000` (en entorno local).

## Base de Datos (PostgreSQL)

La API utiliza variables nativas para la conexión de TypeORM contra PostgreSQL.

- **`DB_HOST`**
  - **Uso:** El host o dominio donde está alojada la base de datos PostgreSQL.
  - **Obligatoria:** Sí.
  - **Valor por defecto:** `localhost`.
- **`DB_PORT`**
  - **Uso:** El puerto donde la base de datos está escuchando conexiones.
  - **Obligatoria:** Sí.
  - **Valor por defecto:** `5432`.
- **`DB_USERNAME`**
  - **Uso:** El usuario configurado para el acceso a la base de datos.
  - **Obligatoria:** Sí.
  - **Valor por defecto:** `postgres`.
- **`DB_PASSWORD`**
  - **Uso:** La contraseña ligada al rol o usuario de base de datos.
  - **Obligatoria:** Sí.
  - **Valor por defecto:** `postgres` (entorno local con Docker).
- **`DB_DATABASE`**
  - **Uso:** El identificador o nombre exacto de la base de datos a usar.
  - **Obligatoria:** Sí.
  - **Valor por defecto:** `backoffice`.

## Privy (Autenticación In-App Wallet)

Privy gestiona la autenticación general y el onboarding de los usuarios en red.

- **`PRIVY_APP_ID`**
  - **Uso:** El identificador público de la aplicación de Privy. Usado a nivel backend para instanciar el Privy Client Node.
  - **Obligatoria:** Sí.
  - **Valor por defecto:** (Vacío/Ninguno, debe sacarse del Dashboard de Privy).
- **`PRIVY_APP_SECRET`**
  - **Uso:** El componente secreto usado en backend para verificar los JSON Web Tokens (Access Tokens) y actuar sobre los datos del usuario.
  - **Obligatoria:** Sí.
  - **Valor por defecto:** (Vacío/Ninguno).

## Didit (Verificación de Identidad KYC)

- **`DIDIT_API_KEY`**
  - **Uso:** La llave o Auth Token principal que habilita hacer solicitudes seguras al API B2B de Didit (por ejemplo, para generar flujos de validación).
  - **Obligatoria:** Sí.
  - **Valor por defecto:** (Vacío/Ninguno).
- **`DIDIT_WORKFLOW_ID`**
  - **Uso:** Identificador del flujo de verificación particular diseñado en el ecosistema Didit para el caso de uso `Stayke`.
  - **Obligatoria:** Sí.
  - **Valor por defecto:** (Vacío/Ninguno).
- **`DIDIT_WEBHOOK_SECRET`**
  - **Uso:** Almacena el secreto con el que Didit firma la data y que el backend utiliza en los middlewares (`diditVerifySignature`) para descifrar la integridad del Request y asegurar que el Webhook viene de ellos legítimamente.
  - **Obligatoria:** Sí.
  - **Valor por defecto:** (Vacío/Ninguno).

## Redis

- **`REDIS_HOST`**

  - **Uso:** Host del servidor Redis para almacenamiento de nonces y sesiones.
  - **Obligatoria:** No.
  - **Valor por defecto:** `localhost`.

- **`REDIS_PORT`**

  - **Uso:** Puerto del servidor Redis.
  - **Obligatoria:** No.
  - **Valor por defecto:** `6379`.

## Autenticación JWT

- **`JWT_SECRET`**

  - **Uso:** Clave secreta para firmar y verificar tokens JWT de autenticación.
  - **Obligatoria:** Sí.
  - **Valor por defecto:** (Vacío/Ninguno, debe generarse una clave segura).

- **`EXPIRES_IN_TOKEN`**

  - **Uso:** Tiempo de expiración del accessToken JWT en segundos.
  - **Obligatoria:** Sí.
  - **Valor por defecto:** `86400` (24 horas).

## Configuración de Solana y Smart Contracts

- **`SOLANA_RPC_URL`**
  - **Uso:** El endpoint del RPC de red donde se leen datos de cuentas, simulan y envían transacciones en Solana.
  - **Obligatoria:** Sí.
  - **Valor por defecto:** `http://127.0.0.1:8899` (Apunta a un `solana-test-validator` local).
- **`SOLANA_WS_URL`**
  - **Uso:** El WebSockets endpoint de suscripción en Solana para escuchar por eventos tiempo real.
  - **Obligatoria:** Sí.
  - **Valor por defecto:** `ws://127.0.0.1:8900`.
- **`STAYKE_CORE_AUTHORITY_PATH`**
  - **Uso:** La ruta absoluta en filesystem hacia el Keypair `.json` del authority u oráculo de Stayke, la cual se necesita para firmar acciones privilegiadas a nombre de la plataforma (Ej. Verificar identificaciones o freeze accounts).
  - **Obligatoria:** Sí.
  - **Valor por defecto:** (Vacío/Ninguno, path de ejemplo: `../stayke_v2/test-keypair.json`).
