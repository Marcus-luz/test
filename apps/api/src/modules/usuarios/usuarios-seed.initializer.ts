import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { SQL_PERFIS_E_PERMISSOES } from './usuarios.seed';

// O synchronize cria as tabelas, mas não os dados iniciais. Fora do desenvolvimento, a migration faz isso.
@Injectable()
export class UsuariosSeedInitializer implements OnApplicationBootstrap {
  constructor(private readonly dataSource: DataSource) {}

  async onApplicationBootstrap(): Promise<void> {
    if (this.dataSource.options.synchronize) {
      await this.dataSource.query(SQL_PERFIS_E_PERMISSOES);
    }
  }
}
