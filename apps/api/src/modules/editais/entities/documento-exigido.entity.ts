import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Edital } from './edital.entity';

@Entity('documentos_exigidos_edital')
export class EditalDocumento {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ type: 'uuid' }) editalId!: string;
  @ManyToOne(() => Edital, { nullable: false, onDelete: 'CASCADE' }) @JoinColumn({ name: 'editalId' }) edital!: Edital;
  @Column({ length: 200 }) descricao!: string;
  @Column({ length: 50 }) etapa!: string;
}
