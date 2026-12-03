import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Usuario } from '../../usuarios/entities/usuario.entity';
import { PapelProponente } from '../propostas.types';
import { Proposta } from './proposta.entity';

// Pessoa física vinculada a uma proposta: o responsável, os sócios e a equipe (RF 1, RF 34).
// Os dados ficam registrados por proposta, como foram declarados naquela submissão.
@Entity({ name: 'proponentes' })
@Unique('UQ_proponentes_proposta_cpf', ['propostaId', 'cpf'])
// Cada proposta tem no máximo um responsável.
@Index('UQ_proponentes_responsavel', ['propostaId'], {
  unique: true,
  where: `"papel" = 'RESPONSAVEL'`,
})
// Somente os 11 dígitos; a validação dos dígitos verificadores fica na aplicação.
@Check('CHK_proponentes_cpf_formato', `"cpf" ~ '^[0-9]{11}$'`)
// O e-mail do responsável é o canal oficial de comunicação.
@Check('CHK_proponentes_email_responsavel', `"papel" <> 'RESPONSAVEL' OR "email" IS NOT NULL`)
export class Proponente {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  propostaId!: string;

  @ManyToOne(() => Proposta, (proposta) => proposta.proponentes, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'propostaId' })
  proposta!: Proposta;

  // Conta no sistema, quando a pessoa tiver uma (o responsável sempre tem).
  @Column({ type: 'uuid', nullable: true })
  usuarioId!: string | null;

  @ManyToOne(() => Usuario, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'usuarioId' })
  usuario!: Usuario | null;

  @Column({ type: 'enum', enum: PapelProponente })
  papel!: PapelProponente;

  @Column({ length: 150 })
  nome!: string;

  @Column({ type: 'char', length: 11 })
  cpf!: string;

  @Column({ type: 'varchar', length: 254, nullable: true })
  email!: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  telefone!: string | null;

  // Função na equipe ou na sociedade (ex.: "CTO", "Sócio-administrador").
  @Column({ type: 'varchar', length: 100, nullable: true })
  funcao!: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  criadoEm!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  atualizadoEm!: Date;
}
