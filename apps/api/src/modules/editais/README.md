# Módulo de editais

Exemplo da separação de responsabilidades usada nos módulos da API:

1. `editais.controller.ts` expõe as rotas HTTP.
2. `dto/` valida os dados que chegam à API; `editais.types.ts` mantém os tipos compartilhados entre aplicação e persistência.
3. `editais.service.ts` representa a camada de aplicação e coordena a operação sem depender dos DTOs HTTP.
4. `editais.repository.ts` concentra as consultas e gravações no banco.
5. `entities/` define o mapeamento da entidade para o PostgreSQL.
6. `editais.module.ts` registra e conecta as dependências do módulo.

Use este módulo como referência ao implementar outros domínios. Regras do processo ficam no service, e consultas TypeORM ficam no repository.

A API inicial expõe apenas a leitura pública (`GET /api/editais`). O caso de uso de criação existe como exemplo de service e repository, mas uma rota de escrita só deve ser exposta depois de implementar autenticação e autorização para o perfil Gestor.
