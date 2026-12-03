import { MigrationInterface, QueryRunner } from 'typeorm';
import { SQL_PERFIS_E_PERMISSOES } from '../../modules/usuarios/usuarios.seed';

export class CriarUsuariosPerfisPermissoes1794096000000 implements MigrationInterface {
  name = 'CriarUsuariosPerfisPermissoes1794096000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await queryRunner.query(`
      CREATE TABLE "permissoes" (
        "codigo" character varying(60) NOT NULL,
        "descricao" character varying(200) NOT NULL,
        CONSTRAINT "PK_56ca5074a73e41d8c5646e14c67" PRIMARY KEY ("codigo")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "perfis" (
        "codigo" character varying(30) NOT NULL,
        "nome" character varying(60) NOT NULL,
        CONSTRAINT "PK_e12db568a1b3caf46bfca286433" PRIMARY KEY ("codigo")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "usuarios" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "nome" character varying(150) NOT NULL,
        "email" character varying(254) NOT NULL,
        "googleSub" character varying(255),
        "perfilCodigo" character varying(30) NOT NULL DEFAULT 'PROPONENTE',
        "ativo" boolean NOT NULL DEFAULT true,
        "criadoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "atualizadoEm" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_446adfc18b35418aac32ae0b7b5" UNIQUE ("email"),
        CONSTRAINT "UQ_72d2cef27920f3d3d2321b0a2aa" UNIQUE ("googleSub"),
        CONSTRAINT "PK_d7281c63c176e152e4c531594a8" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "perfis_permissoes" (
        "perfilCodigo" character varying(30) NOT NULL,
        "permissaoCodigo" character varying(60) NOT NULL,
        CONSTRAINT "PK_41460d3008a13418f782c10159a" PRIMARY KEY ("perfilCodigo", "permissaoCodigo")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_7c7270e65b226b163335456bf4" ON "perfis_permissoes" ("perfilCodigo")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_b14750db493394255abc7ece99" ON "perfis_permissoes" ("permissaoCodigo")`,
    );
    await queryRunner.query(`
      ALTER TABLE "usuarios" ADD CONSTRAINT "FK_a1f21c3746adbf1492f05206b9b"
        FOREIGN KEY ("perfilCodigo") REFERENCES "perfis"("codigo") ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "perfis_permissoes" ADD CONSTRAINT "FK_7c7270e65b226b163335456bf41"
        FOREIGN KEY ("perfilCodigo") REFERENCES "perfis"("codigo") ON DELETE CASCADE ON UPDATE CASCADE
    `);
    await queryRunner.query(`
      ALTER TABLE "perfis_permissoes" ADD CONSTRAINT "FK_b14750db493394255abc7ece990"
        FOREIGN KEY ("permissaoCodigo") REFERENCES "permissoes"("codigo") ON DELETE CASCADE ON UPDATE CASCADE
    `);
    await queryRunner.query(SQL_PERFIS_E_PERMISSOES);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "usuarios"`);
    await queryRunner.query(`DROP TABLE "perfis_permissoes"`);
    await queryRunner.query(`DROP TABLE "perfis"`);
    await queryRunner.query(`DROP TABLE "permissoes"`);
  }
}
