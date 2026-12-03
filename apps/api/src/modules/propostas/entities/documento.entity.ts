import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { SituacaoDocumento, TipoDocumento } from '../propostas.types';
import { Proposta } from './proposta.entity';

// Registro de um documento da proposta (RF 2). Guarda os metadados usados na conferência
// (formato, tamanho e integridade), não o arquivo: o armazenamento está fora do Marco III.
@Entity({ name: 'documentos' })
@Check('CHK_documentos_tamanho_positivo', `"tamanhoBytes" IS NULL OR "tamanhoBytes" > 0`)
@Check('CHK_documentos_hash_formato', `"hashSha256" IS NULL OR "hashSha256" ~ '^[0-9a-f]{64}$'`)
// Documento conferido ou recebido precisa da data de recebimento.
@Check('CHK_documentos_recebimento', `"situacao" = 'PENDENTE' OR "recebidoEm" IS NOT NULL`)
export class Documento {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  propostaId!: string;

  @ManyToOne(() => Proposta, (proposta) => proposta.documentos, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'propostaId' })
  proposta!: Proposta;

  @Column({ type: 'enum', enum: TipoDocumento })
  tipo!: TipoDocumento;

  // Nome do documento como o edital o exige (ex.: "Certidão negativa de débitos").
  @Column({ length: 200 })
  descricao!: string;

  @Column({ type: 'enum', enum: SituacaoDocumento, default: SituacaoDocumento.PENDENTE })
  situacao!: SituacaoDocumento;

  @Column({ type: 'varchar', length: 255, nullable: true })
  nomeArquivo!: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  tipoMime!: string | null;

  @Column({ type: 'integer', nullable: true })
  tamanhoBytes!: number | null;

  // SHA-256 em hexadecimal minúsculo, para conferir a integridade.
  @Column({ type: 'char', length: 64, nullable: true })
  hashSha256!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  recebidoEm!: Date | null;

  // Motivo da recusa ou outra anotação da conferência.
  @Column({ type: 'text', nullable: true })
  observacao!: string | null;

  // RN10: nas propostas recusadas, os comprobatórios são expurgados e o registro fica.
  @Column({ type: 'timestamptz', nullable: true })
  expurgadoEm!: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  criadoEm!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  atualizadoEm!: Date;
}
