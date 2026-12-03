import { Check, Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { FaseEtapa } from '../editais.types';
import { Edital } from './edital.entity';

@Entity({ name: 'etapas' })
@Unique('UQ_etapas_edital_ordem', ['editalId', 'ordem'])
@Check('CHK_etapas_ordem_positiva', `"ordem" > 0`)
@Check('CHK_etapas_periodo', `"dataFim" IS NULL OR "dataInicio" IS NULL OR "dataFim" >= "dataInicio"`)
export class Etapa {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  editalId!: string;

  @ManyToOne(() => Edital, (edital) => edital.etapas, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'editalId' })
  edital!: Edital;

  @Column({ type: 'integer' })
  ordem!: number;

  @Column({ length: 120 })
  nome!: string;

  @Column({ type: 'text', nullable: true })
  descricao!: string | null;

  @Column({ type: 'enum', enum: FaseEtapa })
  fase!: FaseEtapa;

  // Opcionais: editais de fluxo contínuo (RN02) não têm janela fixa.
  @Column({ type: 'timestamptz', nullable: true })
  dataInicio!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  dataFim!: Date | null;
}
