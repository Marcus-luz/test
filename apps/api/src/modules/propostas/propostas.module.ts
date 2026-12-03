import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Documento } from './entities/documento.entity';
import { Organizacao } from './entities/organizacao.entity';
import { Proponente } from './entities/proponente.entity';
import { Proposta } from './entities/proposta.entity';
import { PropostasController } from './propostas.controller';
import { PropostasService } from './propostas.service';
import { ArquivosPropostas } from './arquivos-propostas';
import { PlanoProposta } from './entities/plano-proposta.entity';
import { VersaoPlano } from './entities/versao-plano.entity';
import { AuditoriaModule } from '../auditoria/auditoria.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Proposta,
      Proponente,
      Organizacao,
      Documento,
      PlanoProposta,
      VersaoPlano,
    ]),
    AuditoriaModule,
  ],
  controllers: [PropostasController],
  providers: [PropostasService, ArquivosPropostas],
  exports: [TypeOrmModule],
})
export class PropostasModule {}
