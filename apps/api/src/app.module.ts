import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import Joi from 'joi';
import { AuthModule } from './modules/auth/auth.module';
import { EditaisModule } from '@api/modules/editais/editais.module';
import { HealthController } from '@api/modules/health/health.controller';
import { PropostasModule } from '@api/modules/propostas/propostas.module';
import { AuditoriaModule } from '@api/modules/auditoria/auditoria.module';
import { ResultadosModule } from '@api/modules/resultados/resultados.module';
import { UsuariosModule } from '@api/modules/usuarios/usuarios.module';
import { NotificacoesModule } from '@api/modules/notificacoes/notificacoes.module';
import { TriagemModule } from '@api/modules/triagem/triagem.module';
import { createDatabaseConfig } from './config/database.config';
import { getEnvironmentFiles } from './config/environment';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: getEnvironmentFiles(),
      validationSchema: Joi.object({
        NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
        API_PORT: Joi.number().port().default(3001),
        WEB_ORIGIN: Joi.string().uri().default('http://localhost:3000'),
        DATABASE_URL: Joi.string()
          .uri({ scheme: ['postgres', 'postgresql'] })
          .required(),
      }),
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: createDatabaseConfig,
    }),
    UsuariosModule,
    AuthModule,
    EditaisModule,
    PropostasModule,
    AuditoriaModule,
    ResultadosModule,
    NotificacoesModule,
    TriagemModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
