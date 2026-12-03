'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getSession, logout, AuthApiError } from './api';
import type { AuthenticatedUser } from './types';

type SessionState =
  | { status: 'loading' }
  | { status: 'anonymous' }
  | { status: 'authenticated'; user: AuthenticatedUser }
  | { status: 'expired'; message: string }
  | { status: 'error'; message: string };

export function SessionHeader() {
  const [state, setState] = useState<SessionState>({ status: 'loading' });

  useEffect(() => {
    getSession()
      .then((session) => {
        setState(
          session.authenticated && session.user
            ? { status: 'authenticated', user: session.user }
            : { status: 'anonymous' },
        );
      })
      .catch((error: unknown) => {
        if (error instanceof AuthApiError && error.status === 401) {
          setState({ status: 'expired', message: error.message });
          return;
        }
        setState({
          status: 'error',
          message: error instanceof Error ? error.message : 'Falha ao verificar a sessão.',
        });
      });
  }, []);

  async function handleLogout() {
    try {
      await logout();
      setState({ status: 'anonymous' });
    } catch (error: unknown) {
      setState({
        status: 'error',
        message: error instanceof Error ? error.message : 'Falha ao encerrar a sessão.',
      });
    }
  }

  if (state.status === 'loading') {
    return <p className="text-sm text-slate-500">Verificando sessão...</p>;
  }

  if (state.status === 'authenticated') {
    return (
      <div className="flex items-center gap-4">
        <Link
          href="/painel"
          className="rounded-md bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Acessar painel
        </Link>
        <div className="text-right">
          <p className="font-semibold">{state.user.name}</p>
          <p className="text-sm text-slate-600">
            {state.user.email} · Papel ativo: {state.user.activeRole}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="rounded-md border border-slate-300 px-3 py-2 font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Sair
        </button>
      </div>
    );
  }

  if (state.status === 'expired') {
    return (
      <div className="flex items-center gap-3">
        <p role="alert" className="text-sm text-amber-800">
          {state.message}
        </p>
        <Link
          href="/login?reason=expired"
          className="rounded-md px-3 py-2 font-medium text-emerald-800 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Entrar novamente
        </Link>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <p role="alert" className="text-sm text-red-800">
        {state.message}
      </p>
    );
  }

  return (
    <Link
      href="/login"
      className="rounded-md px-3 py-2 font-medium text-emerald-800 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      Entrar
    </Link>
  );
}

