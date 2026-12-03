# Usuários, perfis e permissões

Entidades e dados iniciais do controle de acesso.

- `usuarios`: identidade (nome, e-mail único, `googleSub` da conta Google) e **um único perfil** por usuário (`perfilCodigo`, padrão `PROPONENTE`).
- `perfis`: `PROPONENTE`, `GESTOR`, `AVALIADOR`, `AUDITOR` e `ADMINISTRADOR`.
- `permissoes` e `perfis_permissoes`: o que cada perfil pode fazer. O mapeamento inicial está em `usuarios.seed.ts`.

Os códigos de perfil e permissão ficam em `usuarios.types.ts`; use esses tipos em vez de strings soltas. A decisão de autorização (guards) pertence ao módulo de autenticação e às tarefas de controle de acesso.

## Schema e dados iniciais

- A migration `CriarUsuariosPerfisPermissoes` cria as tabelas e insere perfis e permissões. Aplique com `npm run migration:run --workspace @pep/api` e reverta com `npm run migration:revert --workspace @pep/api`.
- Em desenvolvimento, o `synchronize` cria as tabelas e o `UsuariosSeedInitializer` insere os dados iniciais ao iniciar a API.
- Para mudar perfis ou permissões, crie uma nova migration; não altere a migration já aplicada.

## Testes

`TEST_DATABASE_URL=... npm run test:integration --workspace @pep/api` aplica a migration num PostgreSQL real e confere que ela corresponde às entidades. **O schema do banco informado é apagado**; use um banco descartável.
