import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Usuario } from '../../usuarios/entities/usuario.entity';

@Entity({ name: 'refresh_tokens' })
@Unique('UQ_refresh_tokens_hash', ['tokenHash'])
@Index('IDX_refresh_tokens_usuario', ['usuarioId'])
@Index('IDX_refresh_tokens_familia', ['familiaId'])
@Check('CHK_refresh_tokens_validade', `"expiraEm" > "criadoEm"`)
export class RefreshToken {
  @PrimaryGeneratedColumn('uuid', { primaryKeyConstraintName: 'PK_refresh_tokens' })
  id!: string;

  @Column({ type: 'uuid' })
  usuarioId!: string;

  @ManyToOne(() => Usuario, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'usuarioId', foreignKeyConstraintName: 'FK_refresh_tokens_usuario' })
  usuario!: Usuario;

  @Column({ type: 'uuid' })
  familiaId!: string;

  @Column({ type: 'char', length: 64 })
  tokenHash!: string;

  @Column({ type: 'timestamptz' })
  expiraEm!: Date;

  @Column({ type: 'timestamptz', nullable: true })
  revogadoEm!: Date | null;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  criadoEm!: Date;
}