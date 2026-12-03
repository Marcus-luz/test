import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { createDatabaseConfig } from '../config/database.config';
import { getEnvironmentFiles } from '../config/environment';

// Usado pela CLI do TypeORM (npm run migration:run / migration:revert).
// Mesma prioridade do ConfigModule: o primeiro arquivo que define a variável vence.
for (const arquivo of getEnvironmentFiles()) {
  if (existsSync(arquivo)) {
    process.loadEnvFile(arquivo);
  }
}

export default new DataSource({
  ...createDatabaseConfig(new ConfigService()),
  entities: [resolve(__dirname, '../modules/**/*.entity{.ts,.js}')],
  synchronize: false,
});
