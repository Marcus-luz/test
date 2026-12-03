import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CodigoPerfil } from '../usuarios.types';
import { Perfil } from './perfil.entity';

@Entity({ name: 'usuarios' })
export class Usuario {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 150 })
  nome!: string;

  @Column({ length: 254, unique: true })
  email!: string;

  // Identificador estável da conta Google ("sub"); preenchido no primeiro login.
  @Column({ type: 'varchar', length: 255, unique: true, nullable: true })
  googleSub!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true, select: false })
  senhaHash!: string | null;

  // Cada usuário tem exatamente um perfil.
  @Column({ type: 'varchar', length: 30, default: 'PROPONENTE' })
  perfilCodigo!: CodigoPerfil;

  @ManyToOne(() => Perfil, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'perfilCodigo', referencedColumnName: 'codigo' })
  perfil!: Perfil;

  @Column({ default: true })
  ativo!: boolean;

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  criadoEm!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  atualizadoEm!: Date;
}
