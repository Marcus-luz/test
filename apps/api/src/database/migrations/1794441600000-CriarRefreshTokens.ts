import { MigrationInterface, QueryRunner } from 'typeorm';

export class CriarRefreshTokens1794441600000 implements MigrationInterface {
  name = 'CriarRefreshTokens1794441600000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await queryRunner.query(`
      CREATE TABLE "refresh_tokens" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "usuarioId" uuid NOT NULL,
        "familiaId" uuid NOT NULL,
        "tokenHash" character(64) NOT NULL,
        "expiraEm" TIMESTAMP WITH TIME ZONE NOT NULL,
        "revogadoEm" TIMESTAMP WITH TIME ZONE,
        "criadoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_refresh_tokens_hash" UNIQUE ("tokenHash"),
        CONSTRAINT "CHK_refresh_tokens_validade" CHECK ("expiraEm" > "criadoEm"),
        CONSTRAINT "PK_refresh_tokens" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_refresh_tokens_usuario" ON "refresh_tokens" ("usuarioId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_refresh_tokens_familia" ON "refresh_tokens" ("familiaId")`,
    );
    await queryRunner.query(`
      ALTER TABLE "refresh_tokens" ADD CONSTRAINT "FK_refresh_tokens_usuario"
        FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "refresh_tokens"`);
  }
}