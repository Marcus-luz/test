import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Proposta } from '../../propostas/entities/proposta.entity';
import { Usuario } from '../../usuarios/entities/usuario.entity';

export enum StatusTriagem { PENDENTE = 'PENDENTE', APROVADA = 'APROVADA', REPROVADA = 'REPROVADA' }
export enum ImpactoAmbiental { ALTO = 'ALTO', MEDIO = 'MEDIO', BAIXO = 'BAIXO' }

@Entity('triagens')
export class Triagem {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ type: 'uuid', unique: true }) propostaId!: string;
  @OneToOne(() => Proposta, { nullable: false, onDelete: 'CASCADE' }) @JoinColumn({ name: 'propostaId' }) proposta!: Proposta;
  @Column({ type: 'uuid' }) avaliadorId!: string;
  @ManyToOne(() => Usuario, { nullable: false, onDelete: 'RESTRICT' }) @JoinColumn({ name: 'avaliadorId' }) avaliador!: Usuario;
  @Column({ type: 'varchar', length: 30 }) baseTecnologica!: string;
  @Column({ type: 'enum', enum: ImpactoAmbiental }) impactoAmbiental!: ImpactoAmbiental;
  @Column({ type: 'enum', enum: StatusTriagem, default: StatusTriagem.PENDENTE }) status!: StatusTriagem;
  @Column({ type: 'text', nullable: true }) parecer!: string | null;
  @CreateDateColumn({ type: 'timestamptz' }) criadoEm!: Date;
  @UpdateDateColumn({ type: 'timestamptz' }) atualizadoEm!: Date;
}
