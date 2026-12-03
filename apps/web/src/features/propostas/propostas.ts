export type Edital = {
  id: string;
  codigo: string;
  titulo: string;
  situacao: string;
  tipo: 'INCUBACAO' | 'ASSOCIADA';
};

export type Pessoa = {
  papel: 'RESPONSAVEL' | 'SOCIO' | 'MEMBRO_EQUIPE';
  nome: string;
  cpf: string;
  email: string;
  telefone: string;
  funcao: string;
};

export type Organizacao = {
  nome: string;
  nomeFantasia: string;
  cnpj: string;
  areaAtuacao: string;
  municipio: string;
  uf: string;
  site: string;
};

export type Proposta = {
  id: string;
  titulo: string;
  resumo: string | null;
  status: string;
  protocolo: string | null;
  atualizadoEm: string;
};

export type Documento = {
  id: string;
  tipo: string;
  descricao: string;
  nomeArquivo: string | null;
  hashSha256: string | null;
  expurgadoEm: string | null;
  situacao: string;
};

export type PropostaDetalhada = Proposta & {
  versao: number;
  areaTecnologica: string | null;
  potencialEmpregos: number | null;
  rendaPotencialMensal: string | null;
  investimentoPrevisto: string | null;
  editalId: string;
  edital: Edital;
  organizacao: Organizacao | null;
  proponentes: (Pessoa & { id: string })[];
  documentos: Documento[];
  plano: Record<string, string | null> | null;
  submetidaEm: string | null;
};

export const situacoes: Record<string, string> = {
  RASCUNHO: 'Rascunho',
  SUBMETIDA: 'Em revisão',
  AJUSTE_SOLICITADO: 'Ajuste solicitado',
  EM_MENTORIA: 'Em mentoria',
  EM_AVALIACAO: 'Em avaliação',
  AGENDADA_BANCA: 'Banca agendada',
  APROVADA: 'Aprovada',
  REPROVADA: 'Reprovada',
};

export const areasTecnologicas: Record<string, string> = {
  SOFTWARE: 'Software',
  ENERGIA: 'Energia',
  HARDWARE: 'Hardware',
  TELECOMUNICACOES: 'Telecomunicações',
  OUTRA: 'Outra',
};

export const papeis: Record<Pessoa['papel'], string> = {
  RESPONSAVEL: 'Responsável',
  SOCIO: 'Sócio',
  MEMBRO_EQUIPE: 'Membro da equipe',
};

export async function lerResposta<T>(response: Response, mensagem: string): Promise<T> {
  if (!response.ok) {
    const dados = (await response.json().catch(() => null)) as {
      message?: string | string[];
    } | null;
    const erro = dados?.message;
    throw new Error((Array.isArray(erro) ? erro.join(' ') : erro) || mensagem);
  }
  return response.json() as Promise<T>;
}
