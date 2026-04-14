import type { DataSourceOptions } from "typeorm";

import * as path from "path";
import { fileURLToPath } from "url";

import { DB } from "../../constants.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isDevelopment = __dirname.includes("/src/");
const ext = isDevelopment ? "ts" : "js";

const entities = [path.join(__dirname, `./entities/**/*.${ext}`)];
const migrations = [path.join(__dirname, `./migrations/**/*.${ext}`)];

export const databaseConfig: DataSourceOptions = {
  database: DB.database,
  entities,
  migrations,
  host: DB.host,
  logging: true,
  password: DB.password,
  port: DB.port,
  /**
   * synchronize: true → TypeORM auto-creates/updates tables on initialize().
   * Use ONLY in development. For production, use migrations.
   */
  synchronize: isDevelopment,
  type: "postgres",
  username: DB.user,
};
