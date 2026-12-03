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
import { Proposta } from '../../propostas/entities/proposta.entity';
import { Usuario } from '../../usuarios/entities/usuario.entity';
import { DecisaoResultado, FaseResultado } from '../resultados.types';

@Entity({ name: 'resultados' })
@Unique('UQ_resultados_proposta_fase', ['propostaId', 'fase'])
@Index('IDX_resultados_fase_publicacao', ['fase', 'publicadoEm'])
@Check('CHK_resultados_pontuacao_nao_negativa', `"pontuacao" >= 0`)
@Check('CHK_resultados_classificacao_positiva', `"classificacao" IS NULL OR "classificacao" > 0`)
@Check(
  'CHK_resultados_publicacao',
  `("publicadoEm" IS NULL AND "publicadoPorId" IS NULL) OR ("publicadoEm" IS NOT NULL AND "publicadoPorId" IS NOT NULL)`,
)
export class Resultado {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'PK_resultados' })
  id!: string;

  @Column({ type: 'uuid' })
  propostaId!: string;

  @ManyToOne(() => Proposta, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'propostaId', foreignKeyConstraintName: 'FK_resultados_proposta' })
  proposta!: Proposta;

  @Column({ type: 'enum', enum: FaseResultado })
  fase!: FaseResultado;

  @Column({ type: 'enum', enum: DecisaoResultado })
  decisao!: DecisaoResultado;

  @Column({ type: 'numeric', precision: 6, scale: 2 })
  pontuacao!: string;

  @Column({ type: 'integer', nullable: true })
  classificacao!: number | null;

  @Column({ type: 'uuid', nullable: true })
  publicadoPorId!: string | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'publicadoPorId', foreignKeyConstraintName: 'FK_resultados_publicado_por' })
  publicadoPor!: Usuario | null;

  @Column({ type: 'timestamptz', nullable: true })
  publicadoEm!: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  criadoEm!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  atualizadoEm!: Date;
}
