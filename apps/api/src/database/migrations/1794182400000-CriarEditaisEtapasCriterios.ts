import { MigrationInterface, QueryRunner } from 'typeorm';

export class CriarEditaisEtapasCriterios1794182400000 implements MigrationInterface {
  name = 'CriarEditaisEtapasCriterios1794182400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await queryRunner.query(
      `CREATE TYPE "public"."editais_tipo_enum" AS ENUM('INCUBACAO', 'ASSOCIADA')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."editais_situacao_enum" AS ENUM('RASCUNHO', 'PUBLICADO', 'SUSPENSO', 'ENCERRADO', 'ARQUIVADO')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."etapas_fase_enum" AS ENUM('SUBMISSAO', 'AVALIACAO', 'PUBLICACAO_RECURSOS', 'VINCULO_PED')`,
    );
    await queryRunner.query(`
      CREATE TABLE "editais" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "codigo" character varying(30) NOT NULL,
        "tipo" "public"."editais_tipo_enum" NOT NULL,
        "titulo" character varying(200) NOT NULL,
        "descricao" text,
        "situacao" "public"."editais_situacao_enum" NOT NULL DEFAULT 'RASCUNHO',
        "prazoAgendamentoPitchDias" integer NOT NULL DEFAULT '10',
        "prazoDivulgacaoResultadoDiasUteis" integer NOT NULL DEFAULT '5',
        "prazoRecursoDiasUteis" integer NOT NULL DEFAULT '3',
        "validadePlanoMeses" integer NOT NULL DEFAULT '6',
        "prazoFormalizacaoCnpjDias" integer NOT NULL DEFAULT '60',
        "notaCorteTotalPercentual" integer NOT NULL DEFAULT '50',
        "notaCorteCriterioPercentual" integer NOT NULL DEFAULT '50',
        "criadoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_feeeceaaa29d44b6653649f2fee" UNIQUE ("codigo"),
        CONSTRAINT "CHK_editais_notas_corte" CHECK ("notaCorteTotalPercentual" BETWEEN 0 AND 100 AND "notaCorteCriterioPercentual" BETWEEN 0 AND 100),
        CONSTRAINT "CHK_editais_prazos_positivos" CHECK ("prazoAgendamentoPitchDias" > 0 AND "prazoDivulgacaoResultadoDiasUteis" > 0 AND "prazoRecursoDiasUteis" > 0 AND "validadePlanoMeses" > 0 AND "prazoFormalizacaoCnpjDias" > 0),
        CONSTRAINT "PK_c59302138fa6ad4bacf58733b12" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "etapas" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "editalId" uuid NOT NULL,
        "ordem" integer NOT NULL,
        "nome" character varying(120) NOT NULL,
        "descricao" text,
        "fase" "public"."etapas_fase_enum" NOT NULL,
        "dataInicio" TIMESTAMP WITH TIME ZONE,
        "dataFim" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "UQ_etapas_edital_ordem" UNIQUE ("editalId", "ordem"),
        CONSTRAINT "CHK_etapas_periodo" CHECK ("dataFim" IS NULL OR "dataInicio" IS NULL OR "dataFim" >= "dataInicio"),
        CONSTRAINT "CHK_etapas_ordem_positiva" CHECK ("ordem" > 0),
        CONSTRAINT "PK_26de329bbb63ed9c4e4023b6c2f" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "criterios" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "editalId" uuid NOT NULL,
        "codigo" character varying(50) NOT NULL,
        "nome" character varying(120) NOT NULL,
        "descricao" text,
        "notaMaxima" numeric(6,2) NOT NULL,
        "ordem" integer NOT NULL,
        CONSTRAINT "UQ_criterios_edital_ordem" UNIQUE ("editalId", "ordem"),
        CONSTRAINT "UQ_criterios_edital_codigo" UNIQUE ("editalId", "codigo"),
        CONSTRAINT "CHK_criterios_nota_maxima_positiva" CHECK ("notaMaxima" > 0),
        CONSTRAINT "CHK_criterios_ordem_positiva" CHECK ("ordem" > 0),
        CONSTRAINT "PK_58ca204366b9d57d5ab4e98a50c" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      ALTER TABLE "etapas" ADD CONSTRAINT "FK_75f3c3b17e8f7dc9bd7ef214403"
        FOREIGN KEY ("editalId") REFERENCES "editais"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "criterios" ADD CONSTRAINT "FK_e87fd629a223c5ec5a5e68b5b89"
        FOREIGN KEY ("editalId") REFERENCES "editais"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "criterios"`);
    await queryRunner.query(`DROP TABLE "etapas"`);
    await queryRunner.query(`DROP TABLE "editais"`);
    await queryRunner.query(`DROP TYPE "public"."etapas_fase_enum"`);
    await queryRunner.query(`DROP TYPE "public"."editais_situacao_enum"`);
    await queryRunner.query(`DROP TYPE "public"."editais_tipo_enum"`);
  }
}
