import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventoAuditoria } from './entities/evento-auditoria.entity';
import { EventoSeguranca } from './entities/evento-seguranca.entity';
import { EventosSegurancaService } from './eventos-seguranca.service';
import { AuditoriaService } from './auditoria.service';
import { AcessoNegadoFilter } from './acesso-negado.filter';
import { APP_FILTER } from '@nestjs/core';
import { HistoricoAuditoriaController } from './historico.controller';
import { HistoricoAuditoriaService } from './historico.service';
import { Proposta } from '../propostas/entities/proposta.entity';
import { Usuario } from '../usuarios/entities/usuario.entity';

@Module({
  imports: [TypeOrmModule.forFeature([EventoAuditoria, EventoSeguranca, Proposta, Usuario])],
  controllers: [HistoricoAuditoriaController],
  providers: [EventosSegurancaService, AuditoriaService, HistoricoAuditoriaService, { provide: APP_FILTER, useClass: AcessoNegadoFilter }],
  exports: [TypeOrmModule, EventosSegurancaService, AuditoriaService],
})
export class AuditoriaModule {}
