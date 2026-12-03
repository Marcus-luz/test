import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Proposta } from '../propostas/entities/proposta.entity';
import { EditalDocumento } from '../editais/entities/documento-exigido.entity';
import { Documento } from '../propostas/entities/documento.entity';
import { PlanoProposta } from '../propostas/entities/plano-proposta.entity';
import { VersaoPlano } from '../propostas/entities/versao-plano.entity';
import { EventoAuditoria } from '../auditoria/entities/evento-auditoria.entity';
import { Notificacao } from '../notificacoes/entities/notificacao.entity';
import { Triagem } from './entities/triagem.entity';
import { Ajuste } from './entities/ajuste.entity';
import { TriagemController, AcompanhamentoController, NotificacoesController } from './triagem.controller';
import { TriagemService } from './triagem.service';
import { AuditoriaModule } from '../auditoria/auditoria.module';
@Module({ imports: [TypeOrmModule.forFeature([Proposta, EditalDocumento, Documento, PlanoProposta, VersaoPlano, EventoAuditoria, Notificacao, Triagem, Ajuste]), AuditoriaModule], controllers: [TriagemController, AcompanhamentoController, NotificacoesController], providers: [TriagemService] })
export class TriagemModule {}
