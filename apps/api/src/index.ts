import type { Express } from "express";

import { AppDataSource } from "#database/appDataSource.js";
import { buildRepositories } from "#database/repositories/globalRepository.js";
import { initSolanaService } from "#services/SolanaService.js";

try {
  await AppDataSource.initialize();
  buildRepositories(AppDataSource);
  await initSolanaService();

  const imported = await import("./app.js");
  const app = imported.default as Express;

  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  const port: number = app.get("PORT");
  app.listen(port, () => {
    console.log(`Example app listening at http://localhost:${port.toString()}`);
  });
} catch (error) {
  console.log(error);
}
