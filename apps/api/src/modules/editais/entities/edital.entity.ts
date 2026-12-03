import { Check, Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { SituacaoEdital, TipoEdital } from '../editais.types';
import { Criterio } from './criterio.entity';
import { Etapa } from './etapa.entity';

@Entity({ name: 'editais' })
@Check('CHK_editais_prazos_positivos', `"prazoAgendamentoPitchDias" > 0 AND "prazoDivulgacaoResultadoDiasUteis" > 0 AND "prazoRecursoDiasUteis" > 0 AND "validadePlanoMeses" > 0 AND "prazoFormalizacaoCnpjDias" > 0`)
@Check('CHK_editais_notas_corte', `"notaCorteTotalPercentual" BETWEEN 0 AND 100 AND "notaCorteCriterioPercentual" BETWEEN 0 AND 100`)
export class Edital {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // Número oficial do edital, ex.: 186/2015.
  @Column({ length: 30, unique: true })
  codigo!: string;

  @Column({ type: 'enum', enum: TipoEdital })
  tipo!: TipoEdital;

  @Column({ length: 200 })
  titulo!: string;

  @Column({ type: 'text', nullable: true })
  descricao!: string | null;

  @Column({
    type: 'enum',
    enum: SituacaoEdital,
    default: SituacaoEdital.RASCUNHO,
  })
  situacao!: SituacaoEdital;

  // RN05: entrevista (pitch) em até 10 dias corridos após o e-mail de resultado.
  @Column({ type: 'integer', default: 10 })
  prazoAgendamentoPitchDias!: number;

  // RN07: resultado final em até 5 dias úteis após a entrega da documentação.
  @Column({ type: 'integer', default: 5 })
  prazoDivulgacaoResultadoDiasUteis!: number;

  // RN08: 3 dias úteis para recurso após o resultado preliminar.
  @Column({ type: 'integer', default: 3 })
  prazoRecursoDiasUteis!: number;

  // RN09: plano aprovado vale 6 meses.
  @Column({ type: 'integer', default: 6 })
  validadePlanoMeses!: number;

  // RN03: 60 dias corridos após a aprovação para formalizar o CNPJ.
  @Column({ type: 'integer', default: 60 })
  prazoFormalizacaoCnpjDias!: number;

  // RN06: desclassifica abaixo de 50% do total ou de 50% em qualquer critério.
  @Column({ type: 'integer', default: 50 })
  notaCorteTotalPercentual!: number;

  @Column({ type: 'integer', default: 50 })
  notaCorteCriterioPercentual!: number;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  criadoEm!: Date;

  @OneToMany(() => Etapa, (etapa) => etapa.edital)
  etapas!: Etapa[];

  @OneToMany(() => Criterio, (criterio) => criterio.edital)
  criterios!: Criterio[];
}
