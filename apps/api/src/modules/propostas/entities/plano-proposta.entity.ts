import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import type { ConteudoPlanoDto } from '../dto/plano.dto';
import { Proposta } from './proposta.entity';

@Entity('planos_proposta')
export class PlanoProposta {
  @PrimaryColumn('uuid')
  propostaId!: string;

  @ManyToOne(() => Proposta, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'propostaId' })
  proposta!: Proposta;

  @Column('jsonb')
  conteudo!: ConteudoPlanoDto;
}
