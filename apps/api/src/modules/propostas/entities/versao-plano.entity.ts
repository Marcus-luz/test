import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import type { ConteudoPlanoDto } from '../dto/plano.dto';
import { Proposta } from './proposta.entity';

@Entity('versoes_plano')
export class VersaoPlano {
  @PrimaryColumn('uuid')
  propostaId!: string;

  @ManyToOne(() => Proposta, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'propostaId' })
  proposta!: Proposta;

  @PrimaryColumn('integer')
  numero!: number;

  @CreateDateColumn({ type: 'timestamptz' })
  criadoEm!: Date;

  @Column('jsonb')
  conteudo!: ConteudoPlanoDto;
}
