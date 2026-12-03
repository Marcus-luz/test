import { resolve } from 'node:path';
import { ConfigService } from '@nestjs/config';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export function createDatabaseConfig(
  config: ConfigService,
): PostgresConnectionOptions & {
  autoLoadEntities: true;
  retryAttempts: number;
  retryDelay: number;
} {
  const environment = config.get<string>('NODE_ENV', 'development');

  return {
    type: 'postgres',
    url: config.getOrThrow<string>('DATABASE_URL'),
    autoLoadEntities: true,
    synchronize: environment === 'development',
    migrationsRun: false,
    migrations: [resolve(__dirname, '../database/migrations/*{.ts,.js}')],
    retryAttempts: 5,
    retryDelay: 3000,
    logging: environment === 'development' ? ['error'] : ['error', 'warn'],
  };
}
