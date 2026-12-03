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
  UpdateDateColumn,
} from 'typeorm';
import { Usuario } from '../../usuarios/entities/usuario.entity';
import { StatusRecurso } from '../resultados.types';
import { Resultado } from './resultado.entity';

@Entity({ name: 'recursos' })
@Unique('UQ_recursos_resultado', ['resultadoId'])
@Index('IDX_recursos_status_protocolado', ['status', 'protocoladoEm'])
@Check(
  'CHK_recursos_decisao',
  `(("status" IN ('PROTOCOLADO', 'EM_ANALISE')) AND "decididoPorId" IS NULL AND "decisao" IS NULL AND "decididoEm" IS NULL) OR (("status" IN ('DEFERIDO', 'INDEFERIDO')) AND "decididoPorId" IS NOT NULL AND "decisao" IS NOT NULL AND length(trim("decisao")) > 0 AND "decididoEm" IS NOT NULL)`,
)
@Check('CHK_recursos_fundamentacao_nao_vazia', `length(trim("fundamentacao")) > 0`)
export class Recurso {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'PK_recursos' })
  id!: string;

  @Column({ type: 'uuid' })
  resultadoId!: string;

  @ManyToOne(() => Resultado, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'resultadoId', foreignKeyConstraintName: 'FK_recursos_resultado' })
  resultado!: Resultado;

  @Column({ type: 'uuid' })
  protocoladoPorId!: string;

  @ManyToOne(() => Usuario, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'protocoladoPorId', foreignKeyConstraintName: 'FK_recursos_protocolado_por' })
  protocoladoPor!: Usuario;

  @Column({ type: 'text' })
  fundamentacao!: string;

  @Column({ type: 'enum', enum: StatusRecurso, default: StatusRecurso.PROTOCOLADO })
  status!: StatusRecurso;

  @CreateDateColumn({ type: 'timestamptz' })
  protocoladoEm!: Date;

  @Column({ type: 'uuid', nullable: true })
  decididoPorId!: string | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'decididoPorId', foreignKeyConstraintName: 'FK_recursos_decidido_por' })
  decididoPor!: Usuario | null;

  @Column({ type: 'text', nullable: true })
  decisao!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  decididoEm!: Date | null;

  @UpdateDateColumn({ type: 'timestamptz' })
  atualizadoEm!: Date;
}
