'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Edital } from '@/features/editais/types';

export default function EditaisPage() {
  const [editais, setEditais] = useState<Edital[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  useEffect(() => {
    fetch('/api/editais', { cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok) throw new Error('Não foi possível carregar os editais.');
        return r.json() as Promise<Edital[]>;
      })
      .then(setEditais)
      .catch((e) => setErro(e.message))
      .finally(() => setCarregando(false));
  }, []);
  return (
    <section className="mx-auto max-w-5xl">
      <h1 className="break-words text-2xl font-bold sm:text-3xl">Editais publicados</h1>
      <p className="mt-3 text-slate-600">
        Encontre uma oportunidade para seu empreendimento e conheça as condições de participação.
      </p>
      {carregando && (
        <p role="status" className="mt-8">
          Carregando editais…
        </p>
      )}
      {erro && (
        <p role="alert" className="mt-8 text-red-800">
          {erro}
        </p>
      )}
      {!carregando && !erro && !editais.length && (
        <p className="mt-8">Nenhum edital publicado no momento.</p>
      )}
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {editais.map((e) => (
          <Link
            key={e.id}
            href={`/editais/${e.id}`}
            className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm transition hover:border-emerald-600"
          >
            <p className="text-sm font-semibold text-emerald-800">
              Edital {e.codigo} · {e.tipo === 'INCUBACAO' ? 'Incubação' : 'Organização associada'}
            </p>
            <h2 className="mt-3 text-xl font-bold">{e.titulo}</h2>
            <p className="mt-3 line-clamp-3 leading-7 text-slate-600">
              {e.descricao || 'Consulte as informações e condições deste edital.'}
            </p>
            <span className="mt-5 inline-block font-semibold text-emerald-800">
              Conhecer edital →
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
