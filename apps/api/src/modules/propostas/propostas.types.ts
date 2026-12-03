// Situação da proposta no funil do processo seletivo (CD conceitual: StatusProposta).
// RASCUNHO cobre o salvamento parcial antes da submissão definitiva (RF 2, RNF 6).
export enum StatusProposta {
  RASCUNHO = 'RASCUNHO',
  SUBMETIDA = 'SUBMETIDA',
  AJUSTE_SOLICITADO = 'AJUSTE_SOLICITADO',
  EM_MENTORIA = 'EM_MENTORIA',
  EM_AVALIACAO = 'EM_AVALIACAO',
  AGENDADA_BANCA = 'AGENDADA_BANCA',
  APROVADA = 'APROVADA',
  REPROVADA = 'REPROVADA',
}

// RN01: só projetos de base tecnológica são elegíveis; a declaração é obrigatória
// na manifestação de interesse (CA-22). OUTRA é registrada para a triagem decidir.
export enum AreaTecnologica {
  SOFTWARE = 'SOFTWARE',
  ENERGIA = 'ENERGIA',
  HARDWARE = 'HARDWARE',
  TELECOMUNICACOES = 'TELECOMUNICACOES',
  OUTRA = 'OUTRA',
}

// RF 34: papel de cada pessoa vinculada à proposta.
export enum PapelProponente {
  RESPONSAVEL = 'RESPONSAVEL',
  SOCIO = 'SOCIO',
  MEMBRO_EQUIPE = 'MEMBRO_EQUIPE',
}

// RF 2: categorias dos documentos da proposta. Os documentos exigidos de cada edital
// são parametrizados no próprio edital (RF 29); esta lista só classifica o registro.
// As categorias comprobatórias são as expurgadas nas propostas recusadas (RN10).
export enum TipoDocumento {
  PLANO_DE_NEGOCIOS = 'PLANO_DE_NEGOCIOS',
  PROJETO_DE_PESQUISA = 'PROJETO_DE_PESQUISA',
  DOCUMENTO_PESSOAL = 'DOCUMENTO_PESSOAL',
  COMPROVANTE_CNPJ = 'COMPROVANTE_CNPJ',
  CERTIDAO = 'CERTIDAO',
  OUTRO = 'OUTRO',
}

// Conferência documental (CA-45): ausente, recebido, aceito ou recusado.
export enum SituacaoDocumento {
  PENDENTE = 'PENDENTE',
  RECEBIDO = 'RECEBIDO',
  VALIDO = 'VALIDO',
  INVALIDO = 'INVALIDO',
}
