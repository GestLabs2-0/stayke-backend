import type { DataSource, Repository } from "typeorm";

import { User } from "#database/models/UserEntity.js";

interface GlobalRepositoryI {
  userRepository: Repository<User>;
}

export const GlobalRepository: GlobalRepositoryI = {} as GlobalRepositoryI;
let initialized = false;

/**
 * Inicializa los repositorios UNA VEZ con el DataSource dado.
 */
export function buildRepositories(dataSource: DataSource): void {
  if (initialized) return;
  Object.assign(GlobalRepository, {
    userRepository: dataSource.getRepository(User),
  });
  initialized = true;

  // I don't want the repositories to change
  Object.freeze(GlobalRepository);
}
