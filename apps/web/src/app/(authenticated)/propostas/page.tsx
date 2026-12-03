'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AuthApiError, authenticatedFetch } from '@/features/auth/api';
import { situacoes, type Proposta } from '@/features/propostas/propostas';

const filtros = [
  { id: 'todas', titulo: 'Todas', vazio: 'Você ainda não tem propostas.' },
  { id: 'submetidas', titulo: 'Submetidas', vazio: 'Você ainda não enviou nenhuma proposta.' },
  {
    id: 'em-analise',
    titulo: 'Em análise',
    vazio: 'Nenhuma proposta está em revisão ou avaliação.',
  },
] as const;

function MinhasPropostas() {
  const busca = useSearchParams();
  const filtro = filtros.find(({ id }) => id === busca.get('filtro')) ?? filtros[0];
  const [items, setItems] = useState<Proposta[] | null>(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    authenticatedFetch('/api/propostas/minhas', { signal: controller.signal, cache: 'no-store' })
      .then(async (resposta) => {
        if (!resposta.ok) throw new Error('Não foi possível carregar suas propostas.');
        return resposta.json() as Promise<Proposta[]>;
      })
      .then(setItems)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setErro(
            cause instanceof AuthApiError
              ? cause.message
              : 'Não foi possível carregar suas propostas.',
          );
        }
      });
    return () => controller.abort();
  }, []);

  const propostas = items?.filter(({ status }) => {
    if (filtro.id === 'submetidas') return status !== 'RASCUNHO';
    if (filtro.id === 'em-analise') return status === 'SUBMETIDA' || status === 'EM_AVALIACAO';
    return true;
  });

  return (
    <section className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Minhas propostas</h2>
          <p className="mt-1 text-slate-600">Rascunhos e propostas vinculados à sua conta.</p>
        </div>
        <Link
          className="rounded-md bg-emerald-800 px-4 py-2 font-semibold text-white"
          href="/propostas/nova"
        >
          Nova proposta
        </Link>
      </div>

      {busca.get('rascunho') === 'salvo' && (
        <p role="status" className="mt-5 rounded-lg bg-emerald-50 p-4 text-emerald-900">
          Rascunho salvo. Abra a proposta quando quiser submeter para análise.
        </p>
      )}
      <nav aria-label="Filtrar propostas por situação" className="mt-6 flex flex-wrap gap-2">
        {filtros.map(({ id, titulo }) => (
          <Link
            key={id}
            href={id === 'todas' ? '/propostas' : `/propostas?filtro=${id}`}
            aria-current={filtro.id === id ? 'page' : undefined}
            className={`rounded-md border px-3 py-2 text-sm font-medium ${filtro.id === id ? 'border-emerald-800 bg-emerald-800 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-700'}`}
          >
            {titulo}
          </Link>
        ))}
      </nav>

      {erro && (
        <p role="alert" className="mt-5 text-red-800">
          {erro}
        </p>
      )}
      {!erro && items === null && (
        <p role="status" className="mt-6 text-slate-600">
          Carregando propostas…
        </p>
      )}
      {propostas?.length === 0 && <p className="mt-6 text-slate-600">{filtro.vazio}</p>}
      {!!propostas?.length && (
        <ul className="mt-6 grid gap-3">
          {propostas.map((proposta) => (
            <li
              key={proposta.id}
              className="min-w-0 rounded-lg border border-slate-200 bg-white p-4"
            >
              <Link
                className="font-semibold break-words text-emerald-900 underline"
                href={`/propostas/${proposta.id}`}
              >
                {proposta.titulo}
              </Link>
              <p className="mt-2">
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-900">
                  {situacoes[proposta.status] ?? proposta.status}
                </span>
              </p>
              {proposta.status !== 'RASCUNHO' && proposta.resumo && (
                <p className="mt-2 line-clamp-2 break-words text-sm text-slate-700">
                  {proposta.resumo}
                </p>
              )}
              {proposta.protocolo && (
                <p className="mt-1 text-sm text-slate-600">Protocolo {proposta.protocolo}</p>
              )}
              <p className="mt-2 text-sm text-slate-600">
                Atualizada em {new Date(proposta.atualizadoEm).toLocaleString('pt-BR')}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function MinhasPropostasPage() {
  return (
    <Suspense fallback={<p role="status">Carregando propostas…</p>}>
      <MinhasPropostas />
    </Suspense>
  );
}
