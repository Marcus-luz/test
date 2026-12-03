import { MigrationInterface, QueryRunner } from 'typeorm';

export class CriarResultadosRecursosHomologacoesNotificacoes1794614400000 implements MigrationInterface {
  name = 'CriarResultadosRecursosHomologacoesNotificacoes1794614400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."resultados_fase_enum" AS ENUM('PRELIMINAR', 'FINAL')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."resultados_decisao_enum" AS ENUM('APROVADA', 'REPROVADA')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."recursos_status_enum" AS ENUM('PROTOCOLADO', 'EM_ANALISE', 'DEFERIDO', 'INDEFERIDO')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."notificacoes_statusenvio_enum" AS ENUM('PENDENTE', 'ENVIADA', 'FALHA')`,
    );
    await queryRunner.query(`
      CREATE TABLE "resultados" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "propostaId" uuid NOT NULL,
        "fase" "public"."resultados_fase_enum" NOT NULL,
        "decisao" "public"."resultados_decisao_enum" NOT NULL,
        "pontuacao" numeric(6,2) NOT NULL,
        "classificacao" integer,
        "publicadoPorId" uuid,
        "publicadoEm" TIMESTAMP WITH TIME ZONE,
        "criadoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "atualizadoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_resultados_proposta_fase" UNIQUE ("propostaId", "fase"),
        CONSTRAINT "CHK_resultados_pontuacao_nao_negativa" CHECK ("pontuacao" >= 0),
        CONSTRAINT "CHK_resultados_classificacao_positiva" CHECK ("classificacao" IS NULL OR "classificacao" > 0),
        CONSTRAINT "CHK_resultados_publicacao" CHECK (("publicadoEm" IS NULL AND "publicadoPorId" IS NULL) OR ("publicadoEm" IS NOT NULL AND "publicadoPorId" IS NOT NULL)),
        CONSTRAINT "PK_resultados" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "recursos" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "resultadoId" uuid NOT NULL,
        "protocoladoPorId" uuid NOT NULL,
        "fundamentacao" text NOT NULL,
        "status" "public"."recursos_status_enum" NOT NULL DEFAULT 'PROTOCOLADO',
        "protocoladoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "decididoPorId" uuid,
        "decisao" text,
        "decididoEm" TIMESTAMP WITH TIME ZONE,
        "atualizadoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_recursos_resultado" UNIQUE ("resultadoId"),
        CONSTRAINT "CHK_recursos_decisao" CHECK ((("status" IN ('PROTOCOLADO', 'EM_ANALISE')) AND "decididoPorId" IS NULL AND "decisao" IS NULL AND "decididoEm" IS NULL) OR (("status" IN ('DEFERIDO', 'INDEFERIDO')) AND "decididoPorId" IS NOT NULL AND "decisao" IS NOT NULL AND length(trim("decisao")) > 0 AND "decididoEm" IS NOT NULL)),
        CONSTRAINT "CHK_recursos_fundamentacao_nao_vazia" CHECK (length(trim("fundamentacao")) > 0),
        CONSTRAINT "PK_recursos" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "homologacoes" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "editalId" uuid NOT NULL,
        "homologadoPorId" uuid NOT NULL,
        "observacao" text,
        "homologadoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_homologacoes_edital" UNIQUE ("editalId"),
        CONSTRAINT "PK_homologacoes" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "notificacoes" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "eventoAuditoriaId" uuid NOT NULL,
        "destinatarioId" uuid NOT NULL,
        "statusAnterior" "public"."propostas_status_enum",
        "statusNovo" "public"."propostas_status_enum" NOT NULL,
        "statusEnvio" "public"."notificacoes_statusenvio_enum" NOT NULL DEFAULT 'PENDENTE',
        "tentativasEnvio" integer NOT NULL DEFAULT 0,
        "enviadaEm" TIMESTAMP WITH TIME ZONE,
        "erroEnvio" text,
        "criadaEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_notificacoes_evento_destinatario" UNIQUE ("eventoAuditoriaId", "destinatarioId"),
        CONSTRAINT "CHK_notificacoes_tentativas" CHECK ("tentativasEnvio" >= 0),
        CONSTRAINT "CHK_notificacoes_status_envio" CHECK (("statusEnvio" = 'ENVIADA' AND "enviadaEm" IS NOT NULL AND "erroEnvio" IS NULL) OR ("statusEnvio" = 'FALHA' AND "enviadaEm" IS NULL AND "erroEnvio" IS NOT NULL) OR ("statusEnvio" = 'PENDENTE' AND "enviadaEm" IS NULL)),
        CONSTRAINT "CHK_notificacoes_transicao_status" CHECK ("statusAnterior" IS NULL OR "statusAnterior" <> "statusNovo"),
        CONSTRAINT "PK_notificacoes" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_resultados_fase_publicacao" ON "resultados" ("fase", "publicadoEm")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_recursos_status_protocolado" ON "recursos" ("status", "protocoladoEm")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_notificacoes_status_criada" ON "notificacoes" ("statusEnvio", "criadaEm")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_notificacoes_destinatario_criada" ON "notificacoes" ("destinatarioId", "criadaEm")`,
    );
    await queryRunner.query(`
      ALTER TABLE "resultados" ADD CONSTRAINT "FK_resultados_proposta"
        FOREIGN KEY ("propostaId") REFERENCES "propostas"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "resultados" ADD CONSTRAINT "FK_resultados_publicado_por"
        FOREIGN KEY ("publicadoPorId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "recursos" ADD CONSTRAINT "FK_recursos_resultado"
        FOREIGN KEY ("resultadoId") REFERENCES "resultados"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "recursos" ADD CONSTRAINT "FK_recursos_protocolado_por"
        FOREIGN KEY ("protocoladoPorId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "recursos" ADD CONSTRAINT "FK_recursos_decidido_por"
        FOREIGN KEY ("decididoPorId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "homologacoes" ADD CONSTRAINT "FK_homologacoes_edital"
        FOREIGN KEY ("editalId") REFERENCES "editais"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "homologacoes" ADD CONSTRAINT "FK_homologacoes_homologado_por"
        FOREIGN KEY ("homologadoPorId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "notificacoes" ADD CONSTRAINT "FK_notificacoes_evento_auditoria"
        FOREIGN KEY ("eventoAuditoriaId") REFERENCES "eventos_auditoria"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "notificacoes" ADD CONSTRAINT "FK_notificacoes_destinatario"
        FOREIGN KEY ("destinatarioId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "notificacoes"`);
    await queryRunner.query(`DROP TABLE "homologacoes"`);
    await queryRunner.query(`DROP TABLE "recursos"`);
    await queryRunner.query(`DROP TABLE "resultados"`);
    await queryRunner.query(`DROP TYPE "public"."notificacoes_statusenvio_enum"`);
    await queryRunner.query(`DROP TYPE "public"."recursos_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."resultados_decisao_enum"`);
    await queryRunner.query(`DROP TYPE "public"."resultados_fase_enum"`);
  }
}
