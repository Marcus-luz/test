'use client';

import { ArrowRight, ClipboardCheck, FilePlus2, Files, Send } from 'lucide-react';
import Link from 'next/link';
import { usePortalProfile } from '@/features/auth/authenticated-layout';

const atalhos = [
  {
    titulo: 'Nova proposta',
    descricao: 'Escolha um edital e comece um rascunho.',
    href: '/propostas/nova',
    Icone: FilePlus2,
    cor: 'bg-emerald-100 text-emerald-800',
  },
  {
    titulo: 'Minhas propostas',
    descricao: 'Acesse seus rascunhos e as propostas que você já criou.',
    href: '/propostas',
    Icone: Files,
    cor: 'bg-sky-100 text-sky-800',
  },
  {
    titulo: 'Propostas submetidas',
    descricao: 'Consulte todas as propostas que você já enviou.',
    href: '/propostas?filtro=submetidas',
    Icone: Send,
    cor: 'bg-indigo-100 text-indigo-800',
  },
  {
    titulo: 'Propostas em análise',
    descricao: 'Veja quais propostas estão em avaliação.',
    href: '/propostas?filtro=em-analise',
    Icone: ClipboardCheck,
    cor: 'bg-amber-100 text-amber-800',
  },
];

export default function PainelPage() {
  const perfil = usePortalProfile();

  return (
    <section aria-labelledby="painel-titulo" className="mx-auto max-w-5xl">
      <h2 id="painel-titulo" className="text-3xl font-bold tracking-tight text-slate-900">
        Visão geral
      </h2>
      {perfil === 'PROPONENTE' ? (
        <section aria-labelledby="atalhos-titulo" className="mt-8">
          <h3 id="atalhos-titulo" className="text-lg font-semibold text-slate-800">
            Ações rápidas
          </h3>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {atalhos.map(({ titulo, descricao, href, Icone, cor }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="group flex h-full min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-500 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700 sm:p-6"
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className={`grid size-12 place-items-center rounded-lg ${cor}`}>
                      <Icone aria-hidden="true" size={23} />
                    </span>
                    <ArrowRight
                      aria-hidden="true"
                      size={19}
                      className="text-slate-500 group-hover:text-emerald-800"
                    />
                  </div>
                  <h4 className="mt-4 text-lg font-semibold text-slate-900">{titulo}</h4>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{descricao}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="mt-4 leading-7 text-slate-600">
          Use o menu para acessar as opções disponíveis para seu perfil.
        </p>
      )}
    </section>
  );
}
