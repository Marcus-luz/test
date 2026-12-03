# Autenticação na interface

Local para telas e estado de sessão da interface. A autenticação efetiva é validada pela API; não coloque segredos OAuth nem lógica de autorização somente no navegador.

## Contrato usado pela interface

- `GET /api/auth/session` retorna `{ authenticated: false }` ou `{ authenticated: true, user }`.
- `user` contém `name`, `email` e `activeRole`, todos confirmados pela API.
- `POST /api/auth/logout` encerra a sessão e deve retornar um status HTTP de sucesso.
- `GET /api/auth/google` inicia o redirecionamento para o provedor; a interface não simula autenticação.
- `401` em `/session` é tratado como sessão expirada e oferece retorno para `/login?reason=expired`.
- Falhas do provedor podem retornar para `/login?reason=provider`, com uma mensagem recuperável.
