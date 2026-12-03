import { MigrationInterface, QueryRunner } from 'typeorm';

export class CriarIndicesConstraintsRetencao1794700800000 implements MigrationInterface {
  name = 'CriarIndicesConstraintsRetencao1794700800000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE INDEX "IDX_usuarios_perfil" ON "usuarios" ("perfilCodigo")`);
    await queryRunner.query(
      `CREATE INDEX "IDX_propostas_edital_status" ON "propostas" ("editalId", "status")`,
    );
    await queryRunner.query(`CREATE INDEX "IDX_propostas_autor" ON "propostas" ("autorId")`);
    await queryRunner.query(`CREATE INDEX "IDX_propostas_status" ON "propostas" ("status")`);
    await queryRunner.query(
      `CREATE INDEX "IDX_proponentes_usuario" ON "proponentes" ("usuarioId") WHERE "usuarioId" IS NOT NULL`,
    );
    await queryRunner.query(`CREATE INDEX "IDX_documentos_proposta" ON "documentos" ("propostaId")`);
    await queryRunner.query(
      `CREATE INDEX "IDX_resultados_publicado_por" ON "resultados" ("publicadoPorId") WHERE "publicadoPorId" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_recursos_protocolado_por" ON "recursos" ("protocoladoPorId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_recursos_decidido_por" ON "recursos" ("decididoPorId") WHERE "decididoPorId" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_homologacoes_homologado_por" ON "homologacoes" ("homologadoPorId")`,
    );

    await queryRunner.query(`
      ALTER TABLE "propostas" ADD CONSTRAINT "CHK_propostas_versao_positiva"
        CHECK ("versao" > 0)
    `);
    await queryRunner.query(`
      ALTER TABLE "documentos" ADD CONSTRAINT "CHK_documentos_expurgo_sem_arquivo"
        CHECK ("expurgadoEm" IS NULL OR "nomeArquivo" IS NULL)
    `);
    await queryRunner.query(`
      ALTER TABLE "eventos_auditoria" ADD CONSTRAINT "CHK_eventos_auditoria_tipo_nao_vazio"
        CHECK (length(trim("tipo")) > 0)
    `);
    await queryRunner.query(`
      ALTER TABLE "eventos_seguranca" ADD CONSTRAINT "CHK_eventos_seguranca_tipo_nao_vazio"
        CHECK (length(trim("tipo")) > 0)
    `);

    await queryRunner.query(`
      CREATE TABLE "politicas_retencao" (
        "recurso" character varying(60) NOT NULL,
        "prazoDias" integer,
        "permanente" boolean NOT NULL DEFAULT false,
        "descricao" text NOT NULL,
        "atualizadoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "CHK_politicas_retencao_prazo" CHECK ("prazoDias" IS NULL OR "prazoDias" >= 0),
        CONSTRAINT "CHK_politicas_retencao_permanente" CHECK (NOT "permanente" OR "prazoDias" IS NULL),
        CONSTRAINT "PK_politicas_retencao" PRIMARY KEY ("recurso")
      )
    `);
    await queryRunner.query(`
      INSERT INTO "politicas_retencao" ("recurso", "prazoDias", "permanente", "descricao") VALUES
        ('DOCUMENTOS_PROPOSTA_RECUSADA', NULL, false,
         'Expurgo dos arquivos comprobatórios de propostas recusadas, mantendo o conteúdo estruturado (RN10, item 7.1 do Edital 271, RES-17). Prazo pendente de parecer jurídico: enquanto for NULL, nada é expurgado.'),
        ('EVENTOS_AUDITORIA', NULL, true,
         'Log imutável para a Auditoria Interna (RN10). Não é expurgado.'),
        ('EVENTOS_SEGURANCA', NULL, false,
         'Eventos de segurança, que incluem endereço IP e agente do usuário (dados pessoais). Prazo a definir; enquanto for NULL, nada é expurgado.'),
        ('REFRESH_TOKENS', NULL, false,
         'Tokens de renovação de sessão vencidos ou revogados. Prazo a definir; enquanto for NULL, nada é removido.')
    `);

    await queryRunner.query(`
      CREATE FUNCTION "fn_propostas_bloquear_exclusao"() RETURNS trigger AS $$
      BEGIN
        IF OLD."status" <> 'RASCUNHO' THEN
          RAISE EXCEPTION 'Proposta % não pode ser excluída: apenas rascunhos podem ser removidos (RN10).', OLD."id";
        END IF;
        RETURN OLD;
      END;
      $$ LANGUAGE plpgsql
    `);
    await queryRunner.query(`
      CREATE TRIGGER "trg_propostas_bloquear_exclusao"
        BEFORE DELETE ON "propostas"
        FOR EACH ROW EXECUTE FUNCTION "fn_propostas_bloquear_exclusao"()
    `);

    await queryRunner.query(`
      CREATE FUNCTION "fn_documentos_validar_expurgo"() RETURNS trigger AS $$
      DECLARE
        v_status text;
      BEGIN
        IF OLD."expurgadoEm" IS NOT NULL AND NEW."expurgadoEm" IS NULL THEN
          RAISE EXCEPTION 'O expurgo do documento % é irreversível.', OLD."id";
        END IF;
        IF OLD."expurgadoEm" IS NULL AND NEW."expurgadoEm" IS NOT NULL THEN
          SELECT "status"::text INTO v_status FROM "propostas" WHERE "id" = NEW."propostaId";
          IF v_status IS DISTINCT FROM 'REPROVADA' THEN
            RAISE EXCEPTION 'Documento % só pode ser expurgado se a proposta estiver recusada (RN10, item 7.1 do Edital 271).', NEW."id";
          END IF;
          INSERT INTO "eventos_auditoria" ("propostaId", "atorId", "tipo")
            VALUES (NEW."propostaId", NULL, 'DOCUMENTO_EXPURGADO');
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql
    `);
    await queryRunner.query(`
      CREATE TRIGGER "trg_documentos_validar_expurgo"
        BEFORE UPDATE OF "expurgadoEm" ON "documentos"
        FOR EACH ROW EXECUTE FUNCTION "fn_documentos_validar_expurgo"()
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TRIGGER "trg_documentos_validar_expurgo" ON "documentos"`);
    await queryRunner.query(`DROP FUNCTION "fn_documentos_validar_expurgo"()`);
    await queryRunner.query(`DROP TRIGGER "trg_propostas_bloquear_exclusao" ON "propostas"`);
    await queryRunner.query(`DROP FUNCTION "fn_propostas_bloquear_exclusao"()`);
    await queryRunner.query(`DROP TABLE "politicas_retencao"`);
    await queryRunner.query(
      `ALTER TABLE "eventos_seguranca" DROP CONSTRAINT "CHK_eventos_seguranca_tipo_nao_vazio"`,
    );
    await queryRunner.query(
      `ALTER TABLE "eventos_auditoria" DROP CONSTRAINT "CHK_eventos_auditoria_tipo_nao_vazio"`,
    );
    await queryRunner.query(
      `ALTER TABLE "documentos" DROP CONSTRAINT "CHK_documentos_expurgo_sem_arquivo"`,
    );
    await queryRunner.query(`ALTER TABLE "propostas" DROP CONSTRAINT "CHK_propostas_versao_positiva"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_homologacoes_homologado_por"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_recursos_decidido_por"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_recursos_protocolado_por"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_resultados_publicado_por"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_documentos_proposta"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_proponentes_usuario"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_propostas_status"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_propostas_autor"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_propostas_edital_status"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_usuarios_perfil"`);
  }
}