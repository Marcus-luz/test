# Recursos compartilhados da API

Use esta pasta apenas para elementos realmente comuns a vários módulos, como guards, decorators e filtros. Regras específicas de um domínio devem permanecer no próprio módulo.
# Controle de acesso da API

Perfis válidos são definidos em `modules/usuarios/usuarios.types.ts` e a associação inicial de permissões está em `modules/usuarios/usuarios.seed.ts`.

Use `@RequireRoles(...perfis)` nos handlers que exigem sessão e perfil específico. O decorator instala `JwtAuthGuard` antes de `RolesGuard`, de modo que requisições sem sessão recebem 401 e sessões autenticadas com perfil não autorizado recebem 403. Rotas sem esse decorator permanecem públicas; isso deve ser intencional e documentado.

## Rotas protegidas atualmente

| Rota | Acesso |
|---|---|
| `GET /api/health` | Público, para healthcheck |
| `GET /api/editais` | Público; retorna somente editais publicados |
| `POST /api/editais` | `GESTOR` |
| `GET /api/auth/session` | Sessão JWT válida |
| `GET /api/auth/google` e callback | OAuth Google |
| `POST /api/auth/refresh` | Exige token de renovação válido no cookie |
| `POST /api/auth/logout` | Revoga a sessão se houver token de renovação e limpa os cookies |

Regras por recurso — por exemplo, autor da proposta, avaliador formalmente designado e sigilo de notas/pareceres — devem ser aplicadas nos serviços/endpoints dessas funcionalidades quando forem criados. A verificação de perfil isolada não substitui essas verificações de propriedade e designação.
