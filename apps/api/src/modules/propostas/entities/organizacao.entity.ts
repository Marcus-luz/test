import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Proposta } from './proposta.entity';

// Empreendimento ou empresa que a proposta representa (RF 1). Uma por proposta.
@Entity({ name: 'organizacoes' })
// Somente os 14 dígitos; a validação dos dígitos verificadores fica na aplicação.
@Check('CHK_organizacoes_cnpj_formato', `"cnpj" IS NULL OR "cnpj" ~ '^[0-9]{14}$'`)
@Check('CHK_organizacoes_uf_formato', `"uf" IS NULL OR "uf" ~ '^[A-Z]{2}$'`)
export class Organizacao {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  // A relação 1:1 já torna a coluna única.
  @Column({ type: 'uuid' })
  propostaId!: string;

  @OneToOne(() => Proposta, (proposta) => proposta.organizacao, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'propostaId' })
  proposta!: Proposta;

  // Razão social, ou o nome do empreendimento enquanto não houver CNPJ.
  @Column({ length: 200 })
  nome!: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  nomeFantasia!: string | null;

  // RN03: opcional na submissão; após a aprovação, há prazo para formalizar a empresa.
  // Não é único: a mesma empresa pode concorrer em editais diferentes.
  @Column({ type: 'char', length: 14, nullable: true })
  cnpj!: string | null;

  // Momento em que o CNPJ foi informado, para acompanhar o prazo de formalização (CA-02).
  @Column({ type: 'timestamptz', nullable: true })
  cnpjInformadoEm!: Date | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  areaAtuacao!: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  municipio!: string | null;

  @Column({ type: 'char', length: 2, nullable: true })
  uf!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  site!: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  criadoEm!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  atualizadoEm!: Date;
}
