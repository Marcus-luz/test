// RN04: cada tipo tem jornada própria; somente ASSOCIADA passa pela fase de Vínculo P&D.
export enum TipoEdital {
  INCUBACAO = 'INCUBACAO',
  ASSOCIADA = 'ASSOCIADA',
}

export enum SituacaoEdital {
  RASCUNHO = 'RASCUNHO',
  PUBLICADO = 'PUBLICADO',
  SUSPENSO = 'SUSPENSO',
  ENCERRADO = 'ENCERRADO',
  ARQUIVADO = 'ARQUIVADO',
}

export enum FaseEtapa {
  SUBMISSAO = 'SUBMISSAO',
  AVALIACAO = 'AVALIACAO',
  PUBLICACAO_RECURSOS = 'PUBLICACAO_RECURSOS',
  VINCULO_PED = 'VINCULO_PED',
}

export type PrazosEdital = {
  prazoAgendamentoPitchDias?: number;
  prazoDivulgacaoResultadoDiasUteis?: number;
  prazoRecursoDiasUteis?: number;
  validadePlanoMeses?: number;
  prazoFormalizacaoCnpjDias?: number;
  notaCorteTotalPercentual?: number;
  notaCorteCriterioPercentual?: number;
};

export type CreateEditalInput = PrazosEdital & {
  codigo: string;
  tipo: TipoEdital;
  titulo: string;
  descricao?: string;
};
