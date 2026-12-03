import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Usuario } from '../../usuarios/entities/usuario.entity';

export enum ResultadoEventoSeguranca {
  SUCESSO = 'SUCESSO',
  FALHA = 'FALHA',
  BLOQUEADO = 'BLOQUEADO',
}

@Entity({ name: 'eventos_seguranca' })
@Index('IDX_eventos_seguranca_usuario_data', ['usuarioId', 'ocorridoEm'])
@Index('IDX_eventos_seguranca_data', ['ocorridoEm'])
export class EventoSeguranca {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'PK_eventos_seguranca' })
  id!: string;

  @Column({ type: 'uuid', nullable: true })
  usuarioId!: string | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'usuarioId', foreignKeyConstraintName: 'FK_eventos_seguranca_usuario' })
  usuario!: Usuario | null;

  @Column({ type: 'varchar', length: 100 })
  tipo!: string;

  @Column({ type: 'enum', enum: ResultadoEventoSeguranca })
  resultado!: ResultadoEventoSeguranca;

  @Column({ type: 'inet', nullable: true })
  enderecoIp!: string | null;

  @Column({ type: 'varchar', length: 512, nullable: true })
  agenteUsuario!: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  ocorridoEm!: Date;
}
