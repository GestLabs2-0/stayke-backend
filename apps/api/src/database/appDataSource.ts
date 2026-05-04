import { DataSource } from "typeorm";

import { databaseConfig } from "./databaseConfig.js";
import { MIGRATIONS } from "./migrations/index.js";
import { ENTITIES } from "./models/index.js";

export const AppDataSource = new DataSource({
  ...databaseConfig,
  entities: ENTITIES,
  migrations: MIGRATIONS,
});
