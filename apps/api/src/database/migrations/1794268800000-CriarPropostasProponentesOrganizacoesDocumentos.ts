import { MigrationInterface, QueryRunner } from 'typeorm';

// Depende das tabelas "usuarios" (#90) e "editais" (#91).
export class CriarPropostasProponentesOrganizacoesDocumentos1794268800000 implements MigrationInterface {
  name = 'CriarPropostasProponentesOrganizacoesDocumentos1794268800000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await queryRunner.query(
      `CREATE TYPE "public"."propostas_areatecnologica_enum" AS ENUM('SOFTWARE', 'ENERGIA', 'HARDWARE', 'TELECOMUNICACOES', 'OUTRA')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."propostas_status_enum" AS ENUM('RASCUNHO', 'SUBMETIDA', 'EM_MENTORIA', 'EM_AVALIACAO', 'AGENDADA_BANCA', 'APROVADA', 'REPROVADA')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."proponentes_papel_enum" AS ENUM('RESPONSAVEL', 'SOCIO', 'MEMBRO_EQUIPE')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."documentos_tipo_enum" AS ENUM('PLANO_DE_NEGOCIOS', 'PROJETO_DE_PESQUISA', 'DOCUMENTO_PESSOAL', 'COMPROVANTE_CNPJ', 'CERTIDAO', 'OUTRO')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."documentos_situacao_enum" AS ENUM('PENDENTE', 'RECEBIDO', 'VALIDO', 'INVALIDO')`,
    );
    await queryRunner.query(`
      CREATE TABLE "propostas" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "editalId" uuid NOT NULL,
        "autorId" uuid NOT NULL,
        "titulo" character varying(200) NOT NULL,
        "resumo" text,
        "areaTecnologica" "public"."propostas_areatecnologica_enum",
        "status" "public"."propostas_status_enum" NOT NULL DEFAULT 'RASCUNHO',
        "protocolo" character varying(30),
        "submetidaEm" TIMESTAMP WITH TIME ZONE,
        "versao" integer NOT NULL,
        "criadoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "atualizadoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_e204dbf0ffffdc1c02b3b25d3a6" UNIQUE ("protocolo"),
        CONSTRAINT "CHK_propostas_submissao" CHECK ("status" = 'RASCUNHO' OR ("protocolo" IS NOT NULL AND "submetidaEm" IS NOT NULL)),
        CONSTRAINT "PK_4dc5b20fe1167ca318d1fc9751a" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "proponentes" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "propostaId" uuid NOT NULL,
        "usuarioId" uuid,
        "papel" "public"."proponentes_papel_enum" NOT NULL,
        "nome" character varying(150) NOT NULL,
        "cpf" character(11) NOT NULL,
        "email" character varying(254),
        "telefone" character varying(20),
        "funcao" character varying(100),
        "criadoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "atualizadoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_proponentes_proposta_cpf" UNIQUE ("propostaId", "cpf"),
        CONSTRAINT "CHK_proponentes_email_responsavel" CHECK ("papel" <> 'RESPONSAVEL' OR "email" IS NOT NULL),
        CONSTRAINT "CHK_proponentes_cpf_formato" CHECK ("cpf" ~ '^[0-9]{11}$'),
        CONSTRAINT "PK_220a026b4552242ecb7091c6977" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_proponentes_responsavel" ON "proponentes" ("propostaId") WHERE "papel" = 'RESPONSAVEL'`,
    );
    await queryRunner.query(`
      CREATE TABLE "organizacoes" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "propostaId" uuid NOT NULL,
        "nome" character varying(200) NOT NULL,
        "nomeFantasia" character varying(200),
        "cnpj" character(14),
        "cnpjInformadoEm" TIMESTAMP WITH TIME ZONE,
        "areaAtuacao" character varying(150),
        "municipio" character varying(100),
        "uf" character(2),
        "site" character varying(255),
        "criadoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "atualizadoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "REL_e826d35722b46c1b5361d7d85b" UNIQUE ("propostaId"),
        CONSTRAINT "CHK_organizacoes_uf_formato" CHECK ("uf" IS NULL OR "uf" ~ '^[A-Z]{2}$'),
        CONSTRAINT "CHK_organizacoes_cnpj_formato" CHECK ("cnpj" IS NULL OR "cnpj" ~ '^[0-9]{14}$'),
        CONSTRAINT "PK_aaa7e243c35cfda8fa5c7d116de" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "documentos" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "propostaId" uuid NOT NULL,
        "tipo" "public"."documentos_tipo_enum" NOT NULL,
        "descricao" character varying(200) NOT NULL,
        "situacao" "public"."documentos_situacao_enum" NOT NULL DEFAULT 'PENDENTE',
        "nomeArquivo" character varying(255),
        "tipoMime" character varying(100),
        "tamanhoBytes" integer,
        "hashSha256" character(64),
        "recebidoEm" TIMESTAMP WITH TIME ZONE,
        "observacao" text,
        "expurgadoEm" TIMESTAMP WITH TIME ZONE,
        "criadoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "atualizadoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "CHK_documentos_recebimento" CHECK ("situacao" = 'PENDENTE' OR "recebidoEm" IS NOT NULL),
        CONSTRAINT "CHK_documentos_hash_formato" CHECK ("hashSha256" IS NULL OR "hashSha256" ~ '^[0-9a-f]{64}$'),
        CONSTRAINT "CHK_documentos_tamanho_positivo" CHECK ("tamanhoBytes" IS NULL OR "tamanhoBytes" > 0),
        CONSTRAINT "PK_30b7ee230a352e7582842d1dc02" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      ALTER TABLE "propostas" ADD CONSTRAINT "FK_871d2db2f4869c3fcf2fd510cc7"
        FOREIGN KEY ("editalId") REFERENCES "editais"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "propostas" ADD CONSTRAINT "FK_b0dbaf9931f5dcc205c7b5758f6"
        FOREIGN KEY ("autorId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "proponentes" ADD CONSTRAINT "FK_a24454829e203c7e6f7e7d2d845"
        FOREIGN KEY ("propostaId") REFERENCES "propostas"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "proponentes" ADD CONSTRAINT "FK_1fd5782de7a67c16524f35a4f13"
        FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "organizacoes" ADD CONSTRAINT "FK_e826d35722b46c1b5361d7d85be"
        FOREIGN KEY ("propostaId") REFERENCES "propostas"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "documentos" ADD CONSTRAINT "FK_a1cf5b72e9cdf969dcd1ea73423"
        FOREIGN KEY ("propostaId") REFERENCES "propostas"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "documentos"`);
    await queryRunner.query(`DROP TABLE "organizacoes"`);
    await queryRunner.query(`DROP TABLE "proponentes"`);
    await queryRunner.query(`DROP TABLE "propostas"`);
    await queryRunner.query(`DROP TYPE "public"."documentos_situacao_enum"`);
    await queryRunner.query(`DROP TYPE "public"."documentos_tipo_enum"`);
    await queryRunner.query(`DROP TYPE "public"."proponentes_papel_enum"`);
    await queryRunner.query(`DROP TYPE "public"."propostas_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."propostas_areatecnologica_enum"`);
  }
}
