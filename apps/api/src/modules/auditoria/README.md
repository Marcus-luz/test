# Auditoria

Local dos eventos de auditoria de propostas e dos eventos de segurança. Eles armazenam somente metadados do evento, nunca o conteúdo da proposta, e são append-only: triggers no PostgreSQL rejeitam atualizações e remoções.
