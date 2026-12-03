import { MigrationInterface, QueryRunner } from 'typeorm';

export class CriarTriagemAjustes1795730000000 implements MigrationInterface {
  name = 'CriarTriagemAjustes1795730000000';
  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TYPE "public"."propostas_status_enum" ADD VALUE IF NOT EXISTS 'AJUSTE_SOLICITADO'`);
    await q.query(`CREATE TYPE "public"."triagens_impactoambiental_enum" AS ENUM ('ALTO','MEDIO','BAIXO')`);
    await q.query(`CREATE TYPE "public"."triagens_status_enum" AS ENUM ('PENDENTE','APROVADA','REPROVADA')`);
    await q.query(`CREATE TYPE "public"."ajustes_status_enum" AS ENUM ('PENDENTE','CORRIGIDO','VENCIDO')`);
    await q.query(`CREATE TABLE "triagens" (
      "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "propostaId" uuid NOT NULL,
      "avaliadorId" uuid NOT NULL, "baseTecnologica" varchar(30) NOT NULL,
      "impactoAmbiental" "public"."triagens_impactoambiental_enum" NOT NULL,
      "status" "public"."triagens_status_enum" NOT NULL DEFAULT 'PENDENTE', "parecer" text,
      "criadoEm" timestamptz NOT NULL DEFAULT now(), "atualizadoEm" timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT "PK_triagens" PRIMARY KEY ("id"), CONSTRAINT "UQ_triagens_proposta" UNIQUE ("propostaId"),
      CONSTRAINT "FK_triagens_proposta" FOREIGN KEY ("propostaId") REFERENCES "propostas"("id") ON DELETE CASCADE,
      CONSTRAINT "FK_triagens_avaliador" FOREIGN KEY ("avaliadorId") REFERENCES "usuarios"("id") ON DELETE RESTRICT)`);
    await q.query(`CREATE TABLE "ajustes" (
      "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "propostaId" uuid NOT NULL,
      "descricaoPendencia" text NOT NULL, "prazo" timestamptz NOT NULL,
      "status" "public"."ajustes_status_enum" NOT NULL DEFAULT 'PENDENTE', "feedback" text,
      "criadoEm" timestamptz NOT NULL DEFAULT now(), "atualizadoEm" timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT "PK_ajustes" PRIMARY KEY ("id"),
      CONSTRAINT "FK_ajustes_proposta" FOREIGN KEY ("propostaId") REFERENCES "propostas"("id") ON DELETE CASCADE)`);
    await q.query(`CREATE INDEX "IDX_ajustes_proposta_status" ON "ajustes" ("propostaId", "status")`);
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP INDEX "IDX_ajustes_proposta_status"`);
    await q.query(`DROP TABLE "ajustes"`); await q.query(`DROP TABLE "triagens"`);
    await q.query(`DROP TYPE "public"."ajustes_status_enum"`);
    await q.query(`DROP TYPE "public"."triagens_status_enum"`);
    await q.query(`DROP TYPE "public"."triagens_impactoambiental_enum"`);
    // O enum de status da proposta é compartilhado e não pode remover um valor em uso.
  }
}
