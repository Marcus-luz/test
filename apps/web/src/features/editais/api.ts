import type { Edital } from './types';

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

export async function listarEditais(): Promise<Edital[]> {
  const response = await fetch(`${apiUrl}/editais`);
  if (!response.ok) {
    throw new Error(`Não foi possível carregar os editais (${response.status}).`);
  }
  return response.json() as Promise<Edital[]>;
}
