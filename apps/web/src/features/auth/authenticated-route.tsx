'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { AuthApiError, getSession, logout, toLayoutUser } from './api';
import { AuthenticatedLayout, type AuthenticatedLayoutUser } from './authenticated-layout';

type RouteState =
  | { status: 'loading' }
  | { status: 'ready'; user: AuthenticatedLayoutUser }
  | { status: 'error'; message: string };

export function AuthenticatedRoute({ children }: { children: ReactNode }) {
  const [state, setState] = useState<RouteState>({ status: 'loading' });
  const router = useRouter();

  useEffect(() => {
    let mounted = true;
    getSession()
      .then((session) => {
        if (!mounted) return;
        if (!session.authenticated || !session.user) {
          router.replace('/login');
          return;
        }
        setState({ status: 'ready', user: toLayoutUser(session.user) });
      })
      .catch((error: unknown) => {
        if (!mounted) return;
        if (error instanceof AuthApiError && error.status === 401) {
          router.replace('/login?reason=expired');
          return;
        }
        setState({
          status: 'error',
          message: error instanceof Error ? error.message : 'Não foi possível verificar sua sessão.',
        });
      });

    return () => {
      mounted = false;
    };
  }, [router]);

  async function handleLogout() {
    try {
      await logout();
      router.replace('/login');
    } catch {
      setState({ status: 'error', message: 'Não foi possível encerrar a sessão. Tente novamente.' });
    }
  }

  if (state.status === 'loading') {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 p-6" role="status">
        <p className="text-sm text-slate-600">Verificando sua sessão…</p>
      </main>
    );
  }

  if (state.status === 'error') {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 p-6">
        <section className="max-w-lg rounded-xl border border-amber-200 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-semibold text-slate-900">Acesso indisponível</h1>
          <p className="mt-3 text-slate-700" role="alert">{state.message}</p>
          <Link className="mt-5 inline-block font-medium text-emerald-800 underline" href="/login">
            Voltar ao login
          </Link>
        </section>
      </main>
    );
  }

  return (
    <AuthenticatedLayout onLogout={handleLogout} user={state.user}>
      {children}
    </AuthenticatedLayout>
  );
}
