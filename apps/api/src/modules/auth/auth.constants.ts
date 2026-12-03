export const COOKIE_ACESSO = 'jwt';
export const COOKIE_RENOVACAO = 'refresh';

export const CAMINHO_COOKIE_RENOVACAO = '/api/auth';

export const ACESSO_PADRAO_SEGUNDOS = 900; 
export const RENOVACAO_PADRAO_DIAS = 7;

export function numeroPositivo(valor: string | undefined, padrao: number): number {
  const numero = Number(valor);
  return Number.isFinite(numero) && numero > 0 ? numero : padrao;
}