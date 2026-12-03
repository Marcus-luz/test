export type SituacaoEdital = 'RASCUNHO' | 'PUBLICADO' | 'SUSPENSO' | 'ENCERRADO' | 'ARQUIVADO';

export type Edital = {
  id: string;
  codigo: string;
  tipo: 'INCUBACAO' | 'ASSOCIADA';
  titulo: string;
  descricao: string | null;
  situacao: SituacaoEdital;
  criadoEm: string;
};
