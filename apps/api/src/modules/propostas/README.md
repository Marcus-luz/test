# Propostas

Local dos casos de uso para submissão e acompanhamento das propostas. Mantenha aqui controller, DTOs, service, repository e entidades relacionados a propostas. O service deve validar as regras do edital antes de persistir uma submissão.
## P3

Rotas em `/api/propostas`, disponíveis no Swagger. Autentique como Proponente no
mesmo navegador. Somente o autor pode consultar ou alterar sua proposta.

- `POST /`, `GET /minhas`, `GET /:id` e `PATCH /:id` gerenciam o rascunho.
- `PUT /:id/organizacao` recebe `{ versao, organizacao }`.
- `POST /:id/proponentes` e `PATCH /:id/proponentes/:pid` recebem os campos
  da pessoa e `versao`. Use `DELETE /:id/proponentes/:pid?versao=N` para remover.
- `PUT /:id/plano` recebe `{ versao, conteudo }`. O detalhe devolve o Plano atual.
  A submissão grava uma cópia em `versoes_plano` na mesma transação.
- `POST /:id/documentos` recebe multipart com `versao`, `tipo`, `descricao` e
  `arquivo`. Envie `substituirId` para trocar um anexo. Use
  `GET /:id/documentos/:did/arquivo` para baixar e
  `DELETE /:id/documentos/:did?versao=N` para remover.
- `POST /:id/submissao` permanece como ponto de entrada da #119.

Operações de edição retornam a nova versão. Use-a na próxima alteração.
O Compose monta um volume privado para anexos. Fora do Compose, configure
`UPLOAD_DIR` ou use a pasta padrão `.uploads-propostas` da API. Faça backup
do volume junto com o banco. `UPLOAD_MAX_BYTES` tem padrão de 10485760 bytes.

Pendências do pacote: confirmar formatos e limites definitivos, confirmar se
o Plano estruturado poderá dispensar PDF na #119 e definir os campos do
Projeto de Pesquisa (por enquanto, PDF). Integrações de leitura do Plano para
Gestor e Avaliador designado e reabertura/reenvio para ajustes dependem de P4/P5.
