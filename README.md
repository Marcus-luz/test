# Grupo 5

# Portal de Editais PampaTec (PEP)

Sistema web que apoia os processos seletivos da PampaTec: **Edital 186/2015** (Incubação) e **Edital 271/2019** (Organizações Associadas). O Gestor cadastra o edital sem mexer em código; os proponentes submetem propostas em campos estruturados; a Comissão avalia por rubrica; o resultado é publicado e homologado; tudo fica num log imutável para a Auditoria.

## Arquitetura e estrutura do projeto

O projeto usa um **monólito modular**: uma interface web e uma API organizada por funcionalidades, sem microserviços. A separação em camadas mantém o código simples de desenvolver e evita misturar regras de negócio, HTTP e acesso ao banco. O módulo de editais é o primeiro exemplo implementado e serve como guia para os próximos módulos.

```text
Pessoa usuária
    │
    ▼
Interface web (Next.js 16, React 19, Tailwind CSS 4)
    │  API REST / JSON
    ▼
API (NestJS 11 sobre Express 5)
    ├── Apresentação: controllers, DTOs, validação e guards
    ├── Aplicação: services e regras do processo
    └── Persistência: repositórios e entidades TypeORM
              │
              ▼
       PostgreSQL 16+
```

### Responsabilidades das camadas

- **Interface (`apps/web`)**: páginas, componentes e formulários. A interface chama a API por HTTP e não acessa o banco de dados diretamente.
- **Apresentação da API**: controllers recebem requisições e retornam respostas; DTOs definem e validam os dados de entrada. Guards aplicam autenticação e autorização.
- **Aplicação**: services executam os casos de uso e as regras do processo seletivo. Não devem depender de detalhes de HTTP nem montar consultas SQL.
- **Persistência**: repositórios encapsulam as operações de leitura e gravação; entidades TypeORM representam os dados armazenados no PostgreSQL.

### Organização de pastas

```text
apps/
  web/
    src/
      app/                 # rotas e páginas Next.js
      components/          # componentes reutilizáveis
      features/            # telas e chamadas de API por funcionalidade
      lib/                 # utilitários compartilhados da interface
  api/
    src/
      modules/
        auth/
        editais/
        propostas/
        avaliacoes/
        resultados/
        auditoria/
        notificacoes/
      common/              # validação, guards e recursos compartilhados
      config/              # configuração e conexão com o banco
      main.ts
docker-compose.yml         # PostgreSQL e MailHog para desenvolvimento local
```

Cada módulo da API segue o mesmo formato, mantendo os arquivos próximos da funcionalidade:

```text
modules/editais/
  editais.module.ts
  editais.controller.ts
  editais.service.ts
  editais.repository.ts
  edital.entity.ts
  dto/
```

O controller encaminha a operação ao service; o service aplica as regras e usa o repositório para persistir ou consultar dados. Os módulos podem se comunicar por services exportados, evitando acesso direto às tabelas de outro módulo. Os READMEs dentro das pastas descrevem o propósito de cada parte.

### Fluxo de uma operação

1. A pessoa usuária preenche uma tela no Next.js.
2. A interface envia uma requisição REST para a API.
3. O controller valida a entrada e verifica autenticação e permissão.
4. O service executa as regras do caso de uso e chama o repositório.
5. O repositório usa TypeORM para consultar ou atualizar o PostgreSQL.
6. A API retorna a resposta; quando aplicável, o caso de uso registra o evento de auditoria e solicita o envio de e-mail.

### Convenções para começar

- Manter a API REST documentada com Swagger e usar DTOs para entrada e saída.
- Usar class-validator de forma consistente para validar entradas.
- Usar Passport com a estratégia Google no login e JWT para as requisições autenticadas; aplicar autorização por perfil em guards do NestJS.
- Registrar eventos de auditoria como histórico somente de acréscimo. A restrição de alteração e exclusão deve ser aplicada também na persistência, não apenas pela ausência de rotas na API.
- Usar Nodemailer para e-mails e um capturador local, como MailHog, durante o desenvolvimento.
- Carregar configurações por ambiente e validar as variáveis necessárias ao iniciar a API.
- Usar PostgreSQL com TypeORM 0.3; manter `synchronize` somente em desenvolvimento e aplicar migrations em teste e produção.
- Executar a aplicação e o PostgreSQL localmente por Docker Compose.
- Manter regras, validações e integrações cobertas por Jest; testar a API HTTP com Supertest e a interface com Testing Library.

### TypeScript, lint e formatação

- `npm run lint`: executa ESLint nos workspaces da API e da interface.
- `npm run format`: formata arquivos suportados pelo Prettier, sem alterar dependências, builds ou arquivos gerados ignorados.
- `npm run format:check`: verifica a formatação sem modificar arquivos.
- `npm run typecheck`: executa `tsc --noEmit` nos dois workspaces.
- Na API, use o alias `@api/*` para importar a partir de `apps/api/src`; ele é resolvido pelo NestJS em desenvolvimento, por `tsconfig-paths` na execução compilada e pelo mapeamento do Jest nos testes.
- Na interface, o alias `@/*` aponta para `apps/web/src/*` e é resolvido pelo Next.js e pelo TypeScript.

As regras de formatação estão em `.prettierrc.json`; os arquivos ignorados estão em `.prettierignore`.

Essa estrutura não inclui microserviços nem bibliotecas adicionais de interface. Geração de PDF no servidor, upload de arquivos e integração com Google Agenda permanecem fora do escopo descrito para este marco.

### Primeiros passos

1. Copie `.env.development.example` para `.env.development`.
2. Inicie PostgreSQL e MailHog com `docker compose up -d`.
3. Instale as dependências com `npm install`.
4. Inicie API e interface com `npm run dev`.

A interface fica em `http://localhost:3000`, a API em `http://localhost:3001/api` e a documentação da API em `http://localhost:3001/api/docs`. Use `npm run build`, `npm run lint` e `npm test` para verificar o projeto.

O GitLab CI executa automaticamente essas validações em cada push e Merge Request,
além de verificar os tipos com `npm run typecheck`. O pipeline usa Node.js 20 LTS
e interrompe a execução quando lint, tipos, testes ou build falham.

### Execução containerizada

Para executar a versão de produção com Docker, use:

```bash
docker compose up --build
```

O Compose inicia PostgreSQL, API, interface web e MailHog. PostgreSQL, API e
interface web têm Dockerfiles próprios; a interface fica em
`http://localhost:3000`, a API em `http://localhost:3001/api` e o MailHog em
`http://localhost:8025`. O Dockerfile do PostgreSQL parte da imagem oficial
`postgres:16-alpine`; os três Dockerfiles ficam na raiz do projeto.

### Variáveis por ambiente

Para a API, use um arquivo por contexto: `.env.development`, `.env.test` ou `.env.production`. Os arquivos `.example` versionados servem como modelo; os arquivos reais são ignorados pelo Git. O contexto é escolhido por `NODE_ENV`, e variáveis fornecidas diretamente pelo ambiente têm prioridade.
