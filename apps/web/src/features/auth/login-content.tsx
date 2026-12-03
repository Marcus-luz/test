'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { AuthImagePanel } from './auth-image-panel';

const providerErrors: Record<string, string> = {
  provider: 'Não foi possível concluir o login pelo provedor. Tente novamente.',
  expired: 'Sua sessão expirou. Entre novamente para continuar.',
};

export function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reason = searchParams.get('reason');
  const errorMessage = reason ? providerErrors[reason] : undefined;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleCredentialsSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      const resposta = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });

      if (!resposta.ok) {
        const dados = (await resposta.json().catch(() => null)) as { message?: string } | null;
        setFormError(dados?.message ?? 'Email ou senha inválidos.');
        return;
      }

      router.replace('/painel');
    } catch {
      setFormError('Não foi possível conectar ao servidor. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-svh grid-cols-1 bg-white lg:grid-cols-12">
      <AuthImagePanel />
      {/* Coluna Direita — Formulário e Autenticação */}
      <section
        aria-labelledby="login-titulo"
        className="relative flex min-w-0 flex-col justify-between gap-6 px-5 py-6 sm:px-10 lg:col-span-7 lg:px-16 lg:py-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
          <Link
            href="/"
            className="text-sm font-medium text-emerald-800 underline underline-offset-4 lg:hidden"
          >
            Voltar para o início
          </Link>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/80 px-3 py-1 text-xs font-medium text-emerald-800">
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-3.5 w-3.5 text-emerald-600"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M10 2.5 16 5v4.7c0 4.1-2.6 7.5-6 8.8-3.4-1.3-6-4.7-6-8.8V5l6-2.5Z"
              />
              <path strokeLinecap="round" strokeLinejoin="round" d="m7.5 10.2 1.7 1.7 3.4-3.6" />
            </svg>
            Acesso Seguro
          </span>
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-4">
          <h1 id="login-titulo" className="text-3xl font-bold tracking-tight text-slate-900">
            Bem vindo de volta!
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Acesse sua conta para continuar na plataforma.
          </p>

          {errorMessage && (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
            >
              {errorMessage}
            </p>
          )}

          {formError && (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
            >
              {formError}
            </p>
          )}

          <form onSubmit={handleCredentialsSubmit} className="mt-5 space-y-3.5">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Insira seu e-mail aqui"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
                Senha
              </label>
              <div className="relative mt-1">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite sua senha"
                  className="w-full rounded-lg border border-slate-300 py-2 pr-16 pl-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  {showPassword ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 w-full rounded-lg bg-[#52a957] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#46964b] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              {submitting ? 'Entrando...' : 'Entrar'}
            </button>
          </form>

          <div className="my-4 flex items-center">
            <div className="grow border-t border-slate-200" />
            <span className="mx-3 shrink text-xs text-slate-400">ou continue com</span>
            <div className="grow border-t border-slate-200" />
          </div>

          <a
            href="/api/auth/google"
            className="flex w-full items-center justify-center gap-3 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          >
            <span className="flex h-5 w-5 items-center justify-center">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4">
                <path
                  fill="#EA4335"
                  d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5Z"
                />
                <path
                  fill="#4285F4"
                  d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 9 0 11.2 0 13.5s.6 4.5 1.6 6.5l3.7-2.8Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 21 7.4 24 12 24Z"
                />
              </svg>
            </span>
            Entrar com Google
          </a>
        </div>

        <footer className="mx-auto max-w-md text-center text-[11px] leading-4 text-slate-400">
          Seus dados estão protegidos e o acesso é controlado por perfis de acordo com as permissões
          da plataforma.
          <p className="mt-4 text-sm text-slate-600">
            Ainda não tem conta?{' '}
            <Link className="font-semibold text-emerald-800 underline" href="/registro">
              Criar uma conta
            </Link>
          </p>
        </footer>
      </section>
    </main>
  );
}
