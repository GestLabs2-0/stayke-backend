import { verifyEnvVariable } from "./utils/verifyEnvVariable.js";

export const PORT = verifyEnvVariable("PORT");

export const DB = {
  database: verifyEnvVariable("DB_NAME"),
  host: verifyEnvVariable("DB_HOST"),
  password: verifyEnvVariable("DB_PASSWORD"),
  port: Number.parseInt(verifyEnvVariable("DB_PORT")),
  user: verifyEnvVariable("DB_USERNAME"),
};

export const BASE_URI = "/api/v1.0";

export const PRIVY_KEYS = {
  appId: verifyEnvVariable("PRIVY_APP_ID"),
  appSecret: verifyEnvVariable("PRIVY_APP_SECRET"),
};

export const DIDIT_KEYS = {
  API_KEY: verifyEnvVariable("DIDIT_API_KEY"),
  WEBHOOK_SECRET: verifyEnvVariable("DIDIT_WEBHOOK_SECRET"),
  WORKFLOW_ID: verifyEnvVariable("DIDIT_WORKFLOW_ID"),
};

export const FRONTEND_URL = verifyEnvVariable("FRONTEND_URL");

export const STAYKE = {
  STAYKE_CORE_AUTHORITY_PATH: verifyEnvVariable("STAYKE_CORE_AUTHORITY_PATH"),
};

export const SOLANA = {
  RPC_URL: verifyEnvVariable("SOLANA_RPC_URL"),
  WS_URL: verifyEnvVariable("SOLANA_WS_URL"),
};
