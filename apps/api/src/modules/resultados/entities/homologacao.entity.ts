import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Edital } from '../../editais/entities/edital.entity';
import { Usuario } from '../../usuarios/entities/usuario.entity';

@Entity({ name: 'homologacoes' })
@Unique('UQ_homologacoes_edital', ['editalId'])
export class Homologacao {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'PK_homologacoes' })
  id!: string;

  @Column({ type: 'uuid' })
  editalId!: string;

  @ManyToOne(() => Edital, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'editalId', foreignKeyConstraintName: 'FK_homologacoes_edital' })
  edital!: Edital;

  @Column({ type: 'uuid' })
  homologadoPorId!: string;

  @ManyToOne(() => Usuario, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'homologadoPorId',
    foreignKeyConstraintName: 'FK_homologacoes_homologado_por',
  })
  homologadoPor!: Usuario;

  @Column({ type: 'text', nullable: true })
  observacao!: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  homologadoEm!: Date;
}
