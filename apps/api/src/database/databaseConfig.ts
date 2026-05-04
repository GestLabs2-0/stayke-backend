import type { DataSourceOptions } from "typeorm";

import { DB } from "../constants.js";

export const databaseConfig: DataSourceOptions = {
  database: DB.database,
  host: DB.host,
  logging: true,
  password: DB.password,
  port: DB.port,
  /**
   * synchronize: true → TypeORM auto-creates/updates tables on initialize().
   * Use ONLY in development. For production, use migrations.
   */
  type: "postgres",
  username: DB.user,
};
