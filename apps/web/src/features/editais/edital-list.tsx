'use client';

import { useEffect, useState } from 'react';
import { listarEditais } from './api';
import type { Edital } from './types';

export function EditalList() {
  const [editais, setEditais] = useState<Edital[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let active = true;

    listarEditais()
      .then((items) => {
        if (active) {
          setEditais(items.filter((edital) => edital.situacao === 'PUBLICADO'));
          setStatus('ready');
        }
      })
      .catch(() => {
        if (active) setStatus('error');
      });

    return () => {
      active = false;
    };
  }, []);

  if (status === 'loading') return <p role="status">Carregando editais...</p>;
  if (status === 'error') {
    return <p role="alert">Não foi possível carregar os editais. Tente novamente mais tarde.</p>;
  }
  if (editais.length === 0) return <p>Nenhum edital publicado no momento.</p>;

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {editais.map((edital) => (
        <li key={edital.id} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold">{edital.titulo}</h3>
          {edital.descricao && <p className="mt-2 text-slate-600">{edital.descricao}</p>}
        </li>
      ))}
    </ul>
  );
}
