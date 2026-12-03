import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Edital } from '../../editais/entities/edital.entity';

@Entity({ name: 'indicadores' })
@Unique('UQ_indicadores_edital_periodo', ['editalId', 'periodoInicio', 'periodoFim'])
@Check('CHK_indicadores_periodo', `"periodoFim" >= "periodoInicio"`)
@Check(
  'CHK_indicadores_valores_nao_negativos',
  `"totalPropostas" >= 0 AND "potencialEmpregos" >= 0 AND "rendaPotencialMensal" >= 0 AND "investimentoPrevisto" >= 0`,
)
export class Indicador {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'PK_indicadores' })
  id!: string;

  @Column({ type: 'uuid' })
  editalId!: string;

  @ManyToOne(() => Edital, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'editalId', foreignKeyConstraintName: 'FK_indicadores_edital' })
  edital!: Edital;

  @Column({ type: 'date' })
  periodoInicio!: string;

  @Column({ type: 'date' })
  periodoFim!: string;

  @Column({ type: 'integer', default: 0 })
  totalPropostas!: number;

  @Column({ type: 'integer', default: 0 })
  potencialEmpregos!: number;

  @Column({ type: 'numeric', precision: 16, scale: 2, default: 0 })
  rendaPotencialMensal!: string;

  @Column({ type: 'numeric', precision: 16, scale: 2, default: 0 })
  investimentoPrevisto!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  calculadoEm!: Date;
}
