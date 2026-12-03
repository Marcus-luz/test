'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { AuthImagePanel } from './auth-image-panel';

export function RegistroForm() {
  const google = useSearchParams().get('google') === '1';
  const router = useRouter();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [pronto, setPronto] = useState(!google);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  useEffect(() => {
    if (!google) return;
    fetch('/api/auth/registro/google', { credentials: 'include', cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok)
          throw new Error('Cadastro expirado. Volte ao login e entre com o Google novamente.');
        return r.json();
      })
      .then((d) => {
        setNome(d.nome);
        setEmail(d.email);
        setPronto(true);
      })
      .catch((e) => setErro(e.message));
  }, [google]);
  async function registrar(event: FormEvent) {
    event.preventDefault();
    if (!google && password !== confirmacao) {
      setErro('As senhas precisam ser iguais.');
      return;
    }
    setEnviando(true);
    setErro('');
    try {
      const r = await fetch('/api/auth/registro', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome, email, ...(!google ? { password } : {}) }),
      });
      if (!r.ok) {
        const d = await r.json();
        throw new Error(Array.isArray(d.message) ? d.message.join(' ') : d.message);
      }
      router.replace('/painel');
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível criar a conta.');
    } finally {
      setEnviando(false);
    }
  }
  const input =
    'mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 read-only:bg-slate-50';
  return (
    <main className="grid min-h-svh grid-cols-1 bg-white lg:grid-cols-12">
      <AuthImagePanel />
      <section
        aria-labelledby="registro-titulo"
        className="flex min-w-0 flex-col px-5 py-8 sm:px-10 lg:col-span-7 lg:px-16"
      >
        <div className="mx-auto my-auto w-full max-w-md">
          <Link href="/" className="text-sm font-medium text-emerald-800 underline lg:hidden">
            Voltar para o início
          </Link>
          <h1
            id="registro-titulo"
            className="mt-6 text-3xl font-bold tracking-tight text-slate-900"
          >
            Criar sua conta
          </h1>
          <p className="mt-3 text-slate-600">
            {google
              ? 'Confirme seus dados para concluir o cadastro com o Google.'
              : 'Cadastre-se para acessar os editais e preparar suas propostas.'}
          </p>
          {erro && (
            <p role="alert" className="mt-4 text-red-800">
              {erro}
            </p>
          )}
          <form onSubmit={registrar} className="mt-6 space-y-4 text-sm font-medium text-slate-700">
            <label className="block">
              Nome completo
              <input
                className={input}
                required
                maxLength={150}
                autoComplete="name"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />
            </label>
            <label className="block">
              E-mail
              <input
                className={input}
                type="email"
                required
                maxLength={254}
                readOnly={google}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            {!google && (
              <>
                <label className="block">
                  Senha
                  <input
                    className={input}
                    type="password"
                    required
                    minLength={8}
                    maxLength={128}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <span className="text-sm text-slate-500">Pelo menos 8 caracteres.</span>
                </label>
                <label className="block">
                  Confirmar senha
                  <input
                    className={input}
                    type="password"
                    required
                    autoComplete="new-password"
                    value={confirmacao}
                    onChange={(e) => setConfirmacao(e.target.value)}
                  />
                </label>
              </>
            )}
            <button
              disabled={!pronto || enviando}
              className="w-full rounded-lg bg-emerald-900 p-3 font-semibold text-white enabled:hover:bg-emerald-800 disabled:opacity-50"
            >
              {enviando ? 'Criando conta…' : 'Concluir cadastro'}
            </button>
          </form>
          <Link href="/login" className="mt-6 inline-block text-emerald-800 underline">
            Já tenho uma conta
          </Link>
        </div>
      </section>
    </main>
  );
}
