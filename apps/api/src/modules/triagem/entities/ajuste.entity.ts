import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Proposta } from '../../propostas/entities/proposta.entity';

export enum StatusAjuste { PENDENTE = 'PENDENTE', CORRIGIDO = 'CORRIGIDO', VENCIDO = 'VENCIDO' }

@Entity('ajustes')
export class Ajuste {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ type: 'uuid' }) propostaId!: string;
  @ManyToOne(() => Proposta, { nullable: false, onDelete: 'CASCADE' }) @JoinColumn({ name: 'propostaId' }) proposta!: Proposta;
  @Column({ type: 'text' }) descricaoPendencia!: string;
  @Column({ type: 'timestamptz' }) prazo!: Date;
  @Column({ type: 'enum', enum: StatusAjuste, default: StatusAjuste.PENDENTE }) status!: StatusAjuste;
  @Column({ type: 'text', nullable: true }) feedback!: string | null;
  @CreateDateColumn({ type: 'timestamptz' }) criadoEm!: Date;
  @UpdateDateColumn({ type: 'timestamptz' }) atualizadoEm!: Date;
}
