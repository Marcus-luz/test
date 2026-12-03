import { MigrationInterface, QueryRunner } from 'typeorm';

export class CriarAuditoriaSegurancaIndicadores1794528000000 implements MigrationInterface {
  name = 'CriarAuditoriaSegurancaIndicadores1794528000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."eventos_seguranca_resultado_enum" AS ENUM('SUCESSO', 'FALHA', 'BLOQUEADO')`,
    );
    await queryRunner.query(`
      ALTER TABLE "propostas"
        ADD "potencialEmpregos" integer,
        ADD "rendaPotencialMensal" numeric(14,2),
        ADD "investimentoPrevisto" numeric(14,2),
        ADD CONSTRAINT "CHK_propostas_indicadores_nao_negativos"
          CHECK (
            ("potencialEmpregos" IS NULL OR "potencialEmpregos" >= 0) AND
            ("rendaPotencialMensal" IS NULL OR "rendaPotencialMensal" >= 0) AND
            ("investimentoPrevisto" IS NULL OR "investimentoPrevisto" >= 0)
          )
    `);
    await queryRunner.query(`
      CREATE TABLE "eventos_auditoria" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "propostaId" uuid NOT NULL,
        "atorId" uuid,
        "tipo" character varying(100) NOT NULL,
        "ocorridoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_eventos_auditoria" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "eventos_seguranca" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "usuarioId" uuid,
        "tipo" character varying(100) NOT NULL,
        "resultado" "public"."eventos_seguranca_resultado_enum" NOT NULL,
        "enderecoIp" inet,
        "agenteUsuario" character varying(512),
        "ocorridoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_eventos_seguranca" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "indicadores" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "editalId" uuid NOT NULL,
        "periodoInicio" date NOT NULL,
        "periodoFim" date NOT NULL,
        "totalPropostas" integer NOT NULL DEFAULT 0,
        "potencialEmpregos" integer NOT NULL DEFAULT 0,
        "rendaPotencialMensal" numeric(16,2) NOT NULL DEFAULT '0',
        "investimentoPrevisto" numeric(16,2) NOT NULL DEFAULT '0',
        "calculadoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_indicadores_edital_periodo" UNIQUE ("editalId", "periodoInicio", "periodoFim"),
        CONSTRAINT "CHK_indicadores_periodo" CHECK ("periodoFim" >= "periodoInicio"),
        CONSTRAINT "CHK_indicadores_valores_nao_negativos" CHECK ("totalPropostas" >= 0 AND "potencialEmpregos" >= 0 AND "rendaPotencialMensal" >= 0 AND "investimentoPrevisto" >= 0),
        CONSTRAINT "PK_indicadores" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_eventos_auditoria_proposta_data" ON "eventos_auditoria" ("propostaId", "ocorridoEm")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_eventos_auditoria_ator_data" ON "eventos_auditoria" ("atorId", "ocorridoEm")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_eventos_seguranca_usuario_data" ON "eventos_seguranca" ("usuarioId", "ocorridoEm")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_eventos_seguranca_data" ON "eventos_seguranca" ("ocorridoEm")`,
    );
    await queryRunner.query(`
      ALTER TABLE "eventos_auditoria" ADD CONSTRAINT "FK_eventos_auditoria_proposta"
        FOREIGN KEY ("propostaId") REFERENCES "propostas"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "eventos_auditoria" ADD CONSTRAINT "FK_eventos_auditoria_ator"
        FOREIGN KEY ("atorId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "eventos_seguranca" ADD CONSTRAINT "FK_eventos_seguranca_usuario"
        FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "indicadores" ADD CONSTRAINT "FK_indicadores_edital"
        FOREIGN KEY ("editalId") REFERENCES "editais"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      CREATE FUNCTION "impedir_alteracao_eventos_imutaveis"() RETURNS trigger AS $$
      BEGIN
        RAISE EXCEPTION 'Eventos de auditoria e segurança são imutáveis';
      END;
      $$ LANGUAGE plpgsql
    `);
    await queryRunner.query(`
      CREATE TRIGGER "TR_eventos_auditoria_imutavel"
        BEFORE UPDATE OR DELETE ON "eventos_auditoria"
        FOR EACH ROW EXECUTE FUNCTION "impedir_alteracao_eventos_imutaveis"()
    `);
    await queryRunner.query(`
      CREATE TRIGGER "TR_eventos_auditoria_sem_truncate"
        BEFORE TRUNCATE ON "eventos_auditoria"
        FOR EACH STATEMENT EXECUTE FUNCTION "impedir_alteracao_eventos_imutaveis"()
    `);
    await queryRunner.query(`
      CREATE TRIGGER "TR_eventos_seguranca_imutavel"
        BEFORE UPDATE OR DELETE ON "eventos_seguranca"
        FOR EACH ROW EXECUTE FUNCTION "impedir_alteracao_eventos_imutaveis"()
    `);
    await queryRunner.query(`
      CREATE TRIGGER "TR_eventos_seguranca_sem_truncate"
        BEFORE TRUNCATE ON "eventos_seguranca"
        FOR EACH STATEMENT EXECUTE FUNCTION "impedir_alteracao_eventos_imutaveis"()
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "indicadores"`);
    await queryRunner.query(`DROP TABLE "eventos_seguranca"`);
    await queryRunner.query(`DROP TABLE "eventos_auditoria"`);
    await queryRunner.query(`DROP FUNCTION "impedir_alteracao_eventos_imutaveis"()`);
    await queryRunner.query(
      `ALTER TABLE "propostas" DROP CONSTRAINT "CHK_propostas_indicadores_nao_negativos", DROP COLUMN "potencialEmpregos", DROP COLUMN "rendaPotencialMensal", DROP COLUMN "investimentoPrevisto"`,
    );
    await queryRunner.query(`DROP TYPE "public"."eventos_seguranca_resultado_enum"`);
  }
}
