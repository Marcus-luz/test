# Migrations

As migrations do TypeORM 0.3 devem ser criadas nesta pasta. A aplicação não executa migrations automaticamente (`migrationsRun: false`); elas devem ser aplicadas explicitamente no processo de deploy.

O `synchronize` fica habilitado somente em desenvolvimento. Em teste e produção, o schema deve ser criado e alterado por migrations versionadas.
