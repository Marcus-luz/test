import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { EventoAuditoria } from '../../auditoria/entities/evento-auditoria.entity';
import { Usuario } from '../../usuarios/entities/usuario.entity';
import { StatusProposta } from '../../propostas/propostas.types';

export enum StatusEnvioNotificacao {
  PENDENTE = 'PENDENTE',
  ENVIADA = 'ENVIADA',
  FALHA = 'FALHA',
}

@Entity({ name: 'notificacoes' })
@Unique('UQ_notificacoes_evento_destinatario', ['eventoAuditoriaId', 'destinatarioId'])
@Index('IDX_notificacoes_status_criada', ['statusEnvio', 'criadaEm'])
@Index('IDX_notificacoes_destinatario_criada', ['destinatarioId', 'criadaEm'])
@Check('CHK_notificacoes_tentativas', `"tentativasEnvio" >= 0`)
@Check(
  'CHK_notificacoes_status_envio',
  `("statusEnvio" = 'ENVIADA' AND "enviadaEm" IS NOT NULL AND "erroEnvio" IS NULL) OR ("statusEnvio" = 'FALHA' AND "enviadaEm" IS NULL AND "erroEnvio" IS NOT NULL) OR ("statusEnvio" = 'PENDENTE' AND "enviadaEm" IS NULL)`,
)
@Check(
  'CHK_notificacoes_transicao_status',
  `"statusAnterior" IS NULL OR "statusAnterior" <> "statusNovo"`,
)
export class Notificacao {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'PK_notificacoes' })
  id!: string;

  @Column({ type: 'uuid' })
  eventoAuditoriaId!: string;

  @ManyToOne(() => EventoAuditoria, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'eventoAuditoriaId',
    foreignKeyConstraintName: 'FK_notificacoes_evento_auditoria',
  })
  eventoAuditoria!: EventoAuditoria;

  @Column({ type: 'uuid' })
  destinatarioId!: string;

  @ManyToOne(() => Usuario, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'destinatarioId', foreignKeyConstraintName: 'FK_notificacoes_destinatario' })
  destinatario!: Usuario;

  @Column({
    type: 'enum',
    enum: StatusProposta,
    enumName: 'propostas_status_enum',
    nullable: true,
  })
  statusAnterior!: StatusProposta | null;

  @Column({ type: 'enum', enum: StatusProposta, enumName: 'propostas_status_enum' })
  statusNovo!: StatusProposta;

  @Column({
    type: 'enum',
    enum: StatusEnvioNotificacao,
    default: StatusEnvioNotificacao.PENDENTE,
  })
  statusEnvio!: StatusEnvioNotificacao;

  @Column({ type: 'integer', default: 0 })
  tentativasEnvio!: number;

  @Column({ type: 'timestamptz', nullable: true })
  enviadaEm!: Date | null;

  @Column({ type: 'text', nullable: true })
  erroEnvio!: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  criadaEm!: Date;
}
