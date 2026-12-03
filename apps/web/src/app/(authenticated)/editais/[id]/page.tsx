'use client';

import Link from 'next/link';
import { useEffect, useState, use } from 'react';
import type { Edital } from '@/features/editais/types';

type Detalhe = Edital & {
  etapas: { id: string; nome: string }[];
  criterios: { id: string; nome: string }[];
};
export default function EditalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [edital, setEdital] = useState<Detalhe | null>(null);
  const [erro, setErro] = useState('');
  useEffect(() => {
    fetch(`/api/editais/${id}`, { cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok)
          throw new Error(
            r.status === 404
              ? 'Edital publicado não encontrado.'
              : 'Não foi possível carregar o edital.',
          );
        return r.json() as Promise<Detalhe>;
      })
      .then(setEdital)
      .catch((e) => setErro(e.message));
  }, [id]);
  return (
    <section className="mx-auto max-w-4xl">
      <Link href="/editais" className="text-emerald-800 underline">
        Voltar aos editais
      </Link>
      {erro && (
        <p role="alert" className="mt-6 text-red-800">
          {erro}
        </p>
      )}
      {!edital && !erro && (
        <p role="status" className="mt-6">
          Carregando edital…
        </p>
      )}
      {edital && (
        <article className="mt-6 min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
          <p className="font-semibold text-emerald-800">
            Edital {edital.codigo} ·{' '}
            {edital.tipo === 'INCUBACAO' ? 'Incubação' : 'Organização associada'}
          </p>
          <h1 className="mt-3 break-words text-2xl font-bold sm:text-3xl">{edital.titulo}</h1>
          <h2 className="mt-8 text-xl font-semibold">Sobre o edital</h2>
          <p className="mt-3 whitespace-pre-wrap leading-8 text-slate-600">
            {edital.descricao || 'A descrição detalhada deste edital ainda não foi informada.'}
          </p>
          {edital.etapas?.length > 0 && (
            <>
              <h2 className="mt-8 text-xl font-semibold">Etapas do processo</h2>
              <ul className="mt-3 list-inside list-disc space-y-2">
                {edital.etapas.map((e) => (
                  <li key={e.id}>{e.nome}</li>
                ))}
              </ul>
            </>
          )}
          {edital.criterios?.length > 0 && (
            <>
              <h2 className="mt-8 text-xl font-semibold">Critérios de avaliação</h2>
              <ul className="mt-3 list-inside list-disc space-y-2">
                {edital.criterios.map((c) => (
                  <li key={c.id}>{c.nome}</li>
                ))}
              </ul>
            </>
          )}
        </article>
      )}
    </section>
  );
}
