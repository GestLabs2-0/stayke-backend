import app from "#app.js";
import { AppDataSource } from "#database/appDataSource.js";
import { buildRepositories } from "#database/repositories/globalRepository.js";

try {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  const port: number = app.get("PORT");

  await AppDataSource.initialize();
  buildRepositories(AppDataSource);

  app.listen(port, () => {
    console.log(`Example app listening at http://localhost:${port.toString()}`);
  });
} catch (error) {
  console.log(error);
}
