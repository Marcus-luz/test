import { MigrationInterface, QueryRunner } from 'typeorm';
export class CriarDocumentosExigidosEdital1795730000001 implements MigrationInterface {
  name = 'CriarDocumentosExigidosEdital1795730000001';
  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TABLE "documentos_exigidos_edital" (
      "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "editalId" uuid NOT NULL,
      "descricao" varchar(200) NOT NULL, "etapa" varchar(50) NOT NULL,
      CONSTRAINT "PK_documentos_exigidos_edital" PRIMARY KEY ("id"),
      CONSTRAINT "FK_documentos_exigidos_edital_edital" FOREIGN KEY ("editalId") REFERENCES "editais"("id") ON DELETE CASCADE)`);
    await q.query(`CREATE INDEX "IDX_documentos_exigidos_edital" ON "documentos_exigidos_edital" ("editalId", "etapa")`);
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP INDEX "IDX_documentos_exigidos_edital"`);
    await q.query(`DROP TABLE "documentos_exigidos_edital"`);
  }
}
