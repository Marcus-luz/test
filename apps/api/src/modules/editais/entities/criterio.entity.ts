import { Check, Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Edital } from './edital.entity';

// Critério da rubrica de avaliação do edital (RN06, RN12).
@Entity({ name: 'criterios' })
@Unique('UQ_criterios_edital_codigo', ['editalId', 'codigo'])
@Unique('UQ_criterios_edital_ordem', ['editalId', 'ordem'])
@Check('CHK_criterios_ordem_positiva', `"ordem" > 0`)
@Check('CHK_criterios_nota_maxima_positiva', `"notaMaxima" > 0`)
export class Criterio {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  editalId!: string;

  @ManyToOne(() => Edital, (edital) => edital.criterios, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'editalId' })
  edital!: Edital;

  @Column({ length: 50 })
  codigo!: string;

  @Column({ length: 120 })
  nome!: string;

  @Column({ type: 'text', nullable: true })
  descricao!: string | null;

  @Column({
    type: 'numeric',
    precision: 6,
    scale: 2,
    transformer: { to: (valor: number) => valor, from: (valor: string) => Number(valor) },
  })
  notaMaxima!: number;

  @Column({ type: 'integer' })
  ordem!: number;
}
