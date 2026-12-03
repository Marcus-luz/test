import { ConfigService } from '@nestjs/config';
import { createDatabaseConfig } from './database.config';

describe('createDatabaseConfig', () => {
  it('habilita sincronização somente em desenvolvimento', () => {
    const config = new ConfigService({
      NODE_ENV: 'development',
      DATABASE_URL: 'postgresql://pep:pep_dev@localhost:5432/pep',
    });

    const options = createDatabaseConfig(config);

    expect(options.type).toBe('postgres');
    expect(options.url).toBe('postgresql://pep:pep_dev@localhost:5432/pep');
    expect(options.autoLoadEntities).toBe(true);
    expect(options.synchronize).toBe(true);
    expect(options.migrationsRun).toBe(false);
  });

  it('desabilita sincronização em teste e produção', () => {
    const config = new ConfigService({
      NODE_ENV: 'production',
      DATABASE_URL: 'postgresql://pep:pep_prod@db:5432/pep',
    });

    expect(createDatabaseConfig(config).synchronize).toBe(false);
  });
});
