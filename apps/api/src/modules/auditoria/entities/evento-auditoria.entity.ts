import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Proposta } from '../../propostas/entities/proposta.entity';
import { Usuario } from '../../usuarios/entities/usuario.entity';

@Entity({ name: 'eventos_auditoria' })
@Index('IDX_eventos_auditoria_proposta_data', ['propostaId', 'ocorridoEm'])
@Index('IDX_eventos_auditoria_ator_data', ['atorId', 'ocorridoEm'])
export class EventoAuditoria {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'PK_eventos_auditoria' })
  id!: string;

  @Column({ type: 'uuid', nullable: true })
  propostaId!: string | null;

  @ManyToOne(() => Proposta, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'propostaId', foreignKeyConstraintName: 'FK_eventos_auditoria_proposta' })
  proposta!: Proposta | null;

  @Column({ type: 'uuid', nullable: true })
  atorId!: string | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'atorId', foreignKeyConstraintName: 'FK_eventos_auditoria_ator' })
  ator!: Usuario | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  atorPerfil!: string | null;

  @Column({ type: 'varchar', length: 100 })
  tipo!: string;

  @Column({ type: 'varchar', length: 50, default: 'PROPOSTA' })
  recursoTipo!: string;

  @Column({ type: 'uuid', nullable: true })
  recursoId!: string | null;

  @Column({ type: 'inet', nullable: true })
  enderecoIp!: string | null;

  @Column({ type: 'varchar', length: 512, nullable: true })
  agenteUsuario!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  origem!: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  ocorridoEm!: Date;
}
