import { MigrationInterface, QueryRunner } from 'typeorm';

export class CriarPlanosPropostas1795720000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "planos_proposta" (
        "propostaId" uuid PRIMARY KEY REFERENCES "propostas"("id") ON DELETE CASCADE,
        "conteudo" jsonb NOT NULL
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "versoes_plano" (
        "propostaId" uuid NOT NULL REFERENCES "propostas"("id") ON DELETE CASCADE,
        "numero" integer NOT NULL,
        "conteudo" jsonb NOT NULL,
        "criadoEm" timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY ("propostaId", "numero")
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "versoes_plano"');
    await queryRunner.query('DROP TABLE "planos_proposta"');
  }
}
