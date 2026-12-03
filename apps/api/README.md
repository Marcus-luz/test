# API

Serviço HTTP do PEP, feito com NestJS, TypeScript, TypeORM e PostgreSQL. Os módulos de negócio ficam em `src/modules`; cada módulo agrupa sua API HTTP, casos de uso e persistência.

## Estrutura

- `src/main.ts`: inicialização da API, prefixo `/api`, validação global e Swagger.
- `src/app.module.ts`: configuração da aplicação, variáveis de ambiente e conexão com o banco.
- `src/modules/health`: endpoint simples para verificar disponibilidade.
- `src/modules/editais`: exemplo completo de controller → service → repository → entidade.
- `src/modules/<domínio>/dto`: formato e validação dos dados recebidos.
- `src/modules/<domínio>/entities`: mapeamento das tabelas com TypeORM.
- `src/config/database.config.ts`: opções da conexão PostgreSQL e do TypeORM 0.3.
- `src/database/migrations`: migrations versionadas do banco.
- `src/common`: componentes compartilhados entre módulos, como guards e decorators.
- `src/config`: validação e configurações usadas pela API.

## Executar

Na raiz do repositório, copie `.env.development.example` para `.env.development`, inicie PostgreSQL e MailHog com `docker compose up -d` e execute `npm install` e `npm run dev`. A API fica em `http://localhost:3001/api`; a documentação Swagger fica em `http://localhost:3001/api/docs`.

O `ConfigModule` carrega primeiro o arquivo correspondente a `NODE_ENV` e depois usa `.env` como fallback. Variáveis fornecidas diretamente no ambiente do sistema têm prioridade sobre os arquivos.

Para testes, copie `.env.test.example` para `.env.test` e execute `npm test`. O Jest define `NODE_ENV=test` automaticamente. Para produção, defina `NODE_ENV=production`, copie `.env.production.example` para `.env.production` e forneça os valores reais por secrets do ambiente de execução.

O TypeORM usa PostgreSQL, descobre entidades registradas pelos módulos com `autoLoadEntities` e sincroniza o schema apenas em `development`. Em `test` e `production`, use migrations antes de iniciar a aplicação. As migrations não são executadas automaticamente pela API.

O endpoint inicial de editais é somente de leitura. Implemente autenticação e autorização antes de expor operações de escrita.
