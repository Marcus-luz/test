import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  VersionColumn,
} from 'typeorm';
import { Edital } from '../../editais/entities/edital.entity';
import { Usuario } from '../../usuarios/entities/usuario.entity';
import { AreaTecnologica, StatusProposta } from '../propostas.types';
import { Documento } from './documento.entity';
import { Organizacao } from './organizacao.entity';
import { Proponente } from './proponente.entity';

@Entity({ name: 'propostas' })
// Fora do rascunho, toda proposta tem protocolo e data de submissão.
@Check(
  'CHK_propostas_submissao',
  `"status" = 'RASCUNHO' OR ("protocolo" IS NOT NULL AND "submetidaEm" IS NOT NULL)`,
)
@Check(
  'CHK_propostas_indicadores_nao_negativos',
  `("potencialEmpregos" IS NULL OR "potencialEmpregos" >= 0) AND ("rendaPotencialMensal" IS NULL OR "rendaPotencialMensal" >= 0) AND ("investimentoPrevisto" IS NULL OR "investimentoPrevisto" >= 0)`,
)
export class Proposta {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // Edital (1) regulamenta propostas (0..*). Edital com propostas não pode ser apagado.
  @Column({ type: 'uuid' })
  editalId!: string;

  @ManyToOne(() => Edital, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'editalId' })
  edital!: Edital;

  // Conta que criou e responde pela proposta no sistema.
  @Column({ type: 'uuid' })
  autorId!: string;

  @ManyToOne(() => Usuario, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'autorId' })
  autor!: Usuario;

  @Column({ length: 200 })
  titulo!: string;

  @Column({ type: 'text', nullable: true })
  resumo!: string | null;

  // RN01 / CA-22: declaração da base tecnológica; obrigatória para submeter.
  @Column({ type: 'enum', enum: AreaTecnologica, nullable: true })
  areaTecnologica!: AreaTecnologica | null;

  @Column({ type: 'integer', nullable: true })
  potencialEmpregos!: number | null;

  @Column({ type: 'numeric', precision: 14, scale: 2, nullable: true })
  rendaPotencialMensal!: string | null;

  @Column({ type: 'numeric', precision: 14, scale: 2, nullable: true })
  investimentoPrevisto!: string | null;

  @Column({ type: 'enum', enum: StatusProposta, default: StatusProposta.RASCUNHO })
  status!: StatusProposta;

  // Gerado na submissão definitiva (issue #119).
  @Column({ type: 'varchar', length: 30, unique: true, nullable: true })
  protocolo!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  submetidaEm!: Date | null;

  // Concorrência controlada por versão (sem coedição em tempo real).
  @VersionColumn()
  versao!: number;

  @CreateDateColumn({ type: 'timestamptz' })
  criadoEm!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  atualizadoEm!: Date;

  @OneToMany(() => Proponente, (proponente) => proponente.proposta)
  proponentes!: Proponente[];

  @OneToOne(() => Organizacao, (organizacao) => organizacao.proposta)
  organizacao!: Organizacao | null;

  @OneToMany(() => Documento, (documento) => documento.proposta)
  documentos!: Documento[];
}
