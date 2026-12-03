import { MigrationInterface, QueryRunner } from 'typeorm';

export class AmpliarEventosAuditoria1795700000000 implements MigrationInterface {
  name = 'AmpliarEventosAuditoria1795700000000';
  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "eventos_auditoria"
      ALTER COLUMN "propostaId" DROP NOT NULL,
      ADD COLUMN "atorPerfil" varchar(30), ADD COLUMN "recursoTipo" varchar(50) DEFAULT 'PROPOSTA',
      ADD COLUMN "recursoId" uuid, ADD COLUMN "enderecoIp" inet,
      ADD COLUMN "agenteUsuario" varchar(512), ADD COLUMN "origem" varchar(255)`);
    await q.query(`UPDATE "eventos_auditoria" SET "recursoTipo" = 'PROPOSTA', "recursoId" = "propostaId" WHERE "recursoTipo" IS NULL`);
    await q.query(`ALTER TABLE "eventos_auditoria" ALTER COLUMN "recursoTipo" SET NOT NULL`);
    await q.query(`CREATE INDEX "IDX_eventos_auditoria_recurso" ON "eventos_auditoria" ("recursoTipo", "recursoId", "ocorridoEm")`);
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP INDEX "IDX_eventos_auditoria_recurso"`);
    await q.query(`ALTER TABLE "eventos_auditoria" ALTER COLUMN "propostaId" SET NOT NULL, DROP COLUMN "atorPerfil", DROP COLUMN "recursoTipo", DROP COLUMN "recursoId", DROP COLUMN "enderecoIp", DROP COLUMN "agenteUsuario", DROP COLUMN "origem"`);
  }
}
