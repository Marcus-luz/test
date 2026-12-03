'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthApiError, authenticatedFetch } from '../auth/api';
import {
  areasTecnologicas,
  lerResposta,
  type Edital,
  type Organizacao,
  type Pessoa,
  type PropostaDetalhada,
} from './propostas';

const etapas = ['Dados da proposta', 'Tecnologia e impacto', 'Organização', 'Proponentes'];
const pessoaVazia = (): Pessoa => ({
  papel: 'SOCIO',
  nome: '',
  cpf: '',
  email: '',
  telefone: '',
  funcao: '',
});
const orgVazia = (): Organizacao => ({
  nome: '',
  nomeFantasia: '',
  cnpj: '',
  areaAtuacao: '',
  municipio: '',
  uf: '',
  site: '',
});

export function PropostaRascunhoForm({ proposta }: { proposta?: PropostaDetalhada }) {
  const router = useRouter();
  const [etapa, setEtapa] = useState(0);
  const tituloEtapa = useRef<HTMLHeadingElement>(null);
  const [editais, setEditais] = useState<Edital[]>([]);
  const [carregandoEditais, setCarregandoEditais] = useState(!proposta);
  const [editalId, setEditalId] = useState(proposta?.editalId ?? '');
  const rascunho = useRef<Pick<PropostaDetalhada, 'id' | 'versao'> | undefined>(proposta);
  const [form, setForm] = useState({
    titulo: proposta?.titulo ?? '',
    resumo: proposta?.resumo ?? '',
    areaTecnologica: proposta?.areaTecnologica ?? '',
    potencialEmpregos: proposta?.potencialEmpregos?.toString() ?? '',
    rendaPotencialMensal: proposta?.rendaPotencialMensal ?? '',
    investimentoPrevisto: proposta?.investimentoPrevisto ?? '',
  });
  const [organizacao, setOrganizacao] = useState<Organizacao>(() => {
    const dados = proposta?.organizacao;
    return dados
      ? {
          nome: dados.nome,
          nomeFantasia: dados.nomeFantasia ?? '',
          cnpj: dados.cnpj ?? '',
          areaAtuacao: dados.areaAtuacao ?? '',
          municipio: dados.municipio ?? '',
          uf: dados.uf ?? '',
          site: dados.site ?? '',
        }
      : orgVazia();
  });
  const [proponentes, setProponentes] = useState<Pessoa[]>(() => {
    const pessoas =
      proposta?.proponentes.map(({ papel, nome, cpf, email, telefone, funcao }) => ({
        papel,
        nome,
        cpf,
        email: email ?? '',
        telefone: telefone ?? '',
        funcao: funcao ?? '',
      })) ?? [];
    const responsavel = pessoas.find((pessoa) => pessoa.papel === 'RESPONSAVEL');
    return [
      responsavel ?? { ...pessoaVazia(), papel: 'RESPONSAVEL' },
      ...pessoas.filter((pessoa) => pessoa.papel !== 'RESPONSAVEL'),
    ];
  });
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');
  const [sessaoExpirada, setSessaoExpirada] = useState(false);
  const salvando = useRef(false);
  const alterado = useRef(false);
  const [ocupado, setOcupado] = useState(false);
  const input = 'mt-1 min-w-0 w-full rounded-md border border-slate-300 bg-white px-3 py-2';

  useEffect(() => {
    if (proposta) return;
    const controller = new AbortController();
    fetch('/api/editais', { signal: controller.signal })
      .then((r) => lerResposta<Edital[]>(r, 'Não foi possível carregar os editais publicados.'))
      .then((rows) => setEditais(rows.filter((e) => e.situacao === 'PUBLICADO')))
      .catch(() => {
        if (!controller.signal.aborted) setErro('Não foi possível carregar os editais publicados.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setCarregandoEditais(false);
      });
    return () => controller.abort();
  }, [proposta]);

  useEffect(() => {
    tituloEtapa.current?.focus();
  }, [etapa]);

  async function salvar(silencioso = false) {
    if (salvando.current) return;
    salvando.current = true;
    alterado.current = false;
    setOcupado(true);
    setErro('');
    try {
      let atual = rascunho.current;
      if (!atual) {
        if (!editalId || !form.titulo.trim())
          throw new Error('Selecione um edital e informe o título para criar o rascunho.');
        const response = await authenticatedFetch('/api/propostas', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ editalId, titulo: form.titulo }),
        });
        atual = await lerResposta<Pick<PropostaDetalhada, 'id' | 'versao'>>(
          response,
          'Não foi possível criar o rascunho.',
        );
        rascunho.current = atual;
      }
      const pessoas = proponentes
        .filter((p) => [p.nome, p.cpf, p.email, p.telefone, p.funcao].some((v) => v.trim()))
        .map((p) => ({
          ...p,
          cpf: p.cpf.replace(/\D/g, ''),
          email: p.email || null,
          telefone: p.telefone || null,
          funcao: p.funcao || null,
        }));
      const payload = {
        versao: atual.versao,
        ...form,
        areaTecnologica: form.areaTecnologica || null,
        potencialEmpregos: form.potencialEmpregos === '' ? null : Number(form.potencialEmpregos),
        rendaPotencialMensal: form.rendaPotencialMensal || null,
        investimentoPrevisto: form.investimentoPrevisto || null,
        organizacao: organizacao.nome.trim()
          ? {
              ...organizacao,
              cnpj: organizacao.cnpj.replace(/\D/g, '') || null,
              nomeFantasia: organizacao.nomeFantasia || null,
              areaAtuacao: organizacao.areaAtuacao || null,
              municipio: organizacao.municipio || null,
              uf: organizacao.uf.toUpperCase() || null,
              site: organizacao.site || null,
            }
          : undefined,
        proponentes: pessoas,
      };
      const response = await authenticatedFetch(`/api/propostas/${atual.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const salvo = await lerResposta<{ versao: number }>(
        response,
        'Não foi possível salvar o rascunho.',
      );
      rascunho.current = { id: atual.id, versao: salvo.versao };
      setSessaoExpirada(false);
      if (silencioso) setMensagem('Rascunho salvo automaticamente.');
      else router.replace('/propostas?rascunho=salvo');
    } catch (cause) {
      setMensagem('');
      setSessaoExpirada(cause instanceof AuthApiError && cause.status === 401);
      setErro(cause instanceof Error ? cause.message : 'Erro ao salvar.');
    } finally {
      salvando.current = false;
      setOcupado(false);
    }
  }

  useEffect(() => {
    if (!proposta || sessaoExpirada) return;
    const timer = window.setInterval(() => {
      if (alterado.current) void salvar(true);
    }, 60_000);
    return () => window.clearInterval(timer);
  });

  function avancar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (ocupado) return;
    if (etapa === etapas.length - 1) {
      void salvar();
      return;
    }
    setErro('');
    setEtapa(etapa + 1);
  }
  return (
    <section className="mx-auto min-w-0 max-w-3xl rounded-xl bg-white p-4 sm:p-6 shadow-sm">
      <p className="text-sm font-semibold uppercase tracking-wide text-emerald-800">Propostas</p>
      <h2 className="mt-2 text-2xl font-bold">{proposta ? 'Editar rascunho' : 'Nova proposta'}</h2>
      <Link href="/propostas" className="mt-3 inline-block text-emerald-800 underline">
        Ver minhas propostas e rascunhos
      </Link>
      <p className="mt-2 text-slate-600">
        Preencha as etapas para salvar um rascunho em Minhas propostas.
      </p>
      <ol aria-label="Etapas da proposta" className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {etapas.map((nome, indice) => (
          <li
            key={nome}
            aria-current={indice === etapa ? 'step' : undefined}
            className={`rounded-lg border px-3 py-2 text-sm ${
              indice === etapa
                ? 'border-emerald-800 bg-emerald-50 font-semibold text-emerald-900'
                : 'border-slate-200 text-slate-600'
            }`}
          >
            {indice + 1}. {nome}
          </li>
        ))}
      </ol>
      {erro && (
        <p role="alert" className="mt-4 rounded bg-red-50 p-3 text-red-800">
          {erro}
          {sessaoExpirada && (
            <>
              {' '}
              <Link
                href="/login?reason=expired"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold underline"
              >
                Entrar em outra aba
              </Link>
              {' e voltar a este formulário para salvar.'}
            </>
          )}
        </p>
      )}
      {mensagem && (
        <p role="status" className="mt-4 rounded bg-emerald-50 p-3 text-emerald-900">
          {mensagem}
        </p>
      )}
      <form
        onSubmit={avancar}
        onChange={() => {
          alterado.current = true;
        }}
        className="mt-6"
      >
        <h3 ref={tituloEtapa} tabIndex={-1} className="mb-4 text-lg font-semibold">
          {etapas[etapa]}
        </h3>
        <fieldset disabled={ocupado} className="grid gap-5">
          {etapa === 0 && (
            <>
              <label>
                Edital publicado
                <select
                  className={input}
                  value={editalId}
                  required
                  disabled={!!proposta || carregandoEditais}
                  onChange={(e) => setEditalId(e.target.value)}
                >
                  <option value="">
                    {carregandoEditais ? 'Carregando editais…' : 'Selecione'}
                  </option>
                  {(proposta ? [proposta.edital] : editais).map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.codigo} — {e.titulo}
                    </option>
                  ))}
                </select>
              </label>
              {!carregandoEditais && !proposta && editais.length === 0 && !erro && (
                <p className="text-sm text-slate-600">Nenhum edital publicado está disponível.</p>
              )}
              <label>
                Título da proposta
                <input
                  className={input}
                  maxLength={200}
                  required
                  value={form.titulo}
                  onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                />
              </label>
              <label>
                Resumo
                <textarea
                  className={input}
                  rows={4}
                  value={form.resumo}
                  onChange={(e) => setForm({ ...form, resumo: e.target.value })}
                />
              </label>
            </>
          )}
          {etapa === 1 && (
            <>
              <label>
                Área tecnológica
                <select
                  className={input}
                  value={form.areaTecnologica}
                  onChange={(e) => setForm({ ...form, areaTecnologica: e.target.value })}
                >
                  <option value="">Selecione</option>
                  {Object.entries(areasTecnologicas).map(([v, nome]) => (
                    <option key={v} value={v}>
                      {nome}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid gap-4 sm:grid-cols-3">
                <label>
                  Número de empregos
                  <input
                    className={input}
                    type="number"
                    min="0"
                    max="1000000"
                    value={form.potencialEmpregos}
                    onChange={(e) => setForm({ ...form, potencialEmpregos: e.target.value })}
                  />
                </label>
                <label>
                  Renda mensal potencial
                  <input
                    className={input}
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.rendaPotencialMensal}
                    onChange={(e) => setForm({ ...form, rendaPotencialMensal: e.target.value })}
                  />
                </label>
                <label>
                  Investimento previsto
                  <input
                    className={input}
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.investimentoPrevisto}
                    onChange={(e) => setForm({ ...form, investimentoPrevisto: e.target.value })}
                  />
                </label>
              </div>
            </>
          )}
          {etapa === 2 && (
            <fieldset className="grid gap-3 rounded border p-4">
              <label>
                Nome do empreendimento
                <input
                  className={input}
                  required={Object.values(organizacao).some((valor) => valor.trim() !== '')}
                  value={organizacao.nome}
                  onChange={(e) => setOrganizacao({ ...organizacao, nome: e.target.value })}
                />
              </label>
              <label>
                Nome fantasia
                <input
                  className={input}
                  value={organizacao.nomeFantasia}
                  onChange={(e) => setOrganizacao({ ...organizacao, nomeFantasia: e.target.value })}
                />
              </label>
              <label>
                CNPJ (opcional)
                <input
                  className={input}
                  inputMode="numeric"
                  maxLength={18}
                  value={organizacao.cnpj}
                  onChange={(e) => setOrganizacao({ ...organizacao, cnpj: e.target.value })}
                />
              </label>
              <label>
                Área de atuação
                <input
                  className={input}
                  value={organizacao.areaAtuacao}
                  onChange={(e) => setOrganizacao({ ...organizacao, areaAtuacao: e.target.value })}
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-3">
                <label>
                  Município
                  <input
                    className={input}
                    value={organizacao.municipio}
                    onChange={(e) => setOrganizacao({ ...organizacao, municipio: e.target.value })}
                  />
                </label>
                <label>
                  UF
                  <input
                    className={input}
                    maxLength={2}
                    value={organizacao.uf}
                    onChange={(e) => setOrganizacao({ ...organizacao, uf: e.target.value })}
                  />
                </label>
                <label>
                  Site
                  <input
                    className={input}
                    type="url"
                    value={organizacao.site}
                    onChange={(e) => setOrganizacao({ ...organizacao, site: e.target.value })}
                  />
                </label>
              </div>
            </fieldset>
          )}
          {etapa === 3 && (
            <fieldset className="grid gap-3 rounded border p-4">
              {proponentes.map((p, i) => (
                <div className="grid gap-3 rounded bg-slate-50 p-3 sm:grid-cols-2" key={i}>
                  <label>
                    Papel
                    <select
                      className={input}
                      value={p.papel}
                      disabled={i === 0}
                      onChange={(e) =>
                        setProponentes(
                          proponentes.map((x, j) =>
                            j === i ? { ...x, papel: e.target.value as Pessoa['papel'] } : x,
                          ),
                        )
                      }
                    >
                      {i === 0 && <option value="RESPONSAVEL">Responsável</option>}
                      <option value="SOCIO">Sócio</option>
                      <option value="MEMBRO_EQUIPE">Membro da equipe</option>
                    </select>
                  </label>
                  <label>
                    Nome
                    <input
                      className={input}
                      required={[p.nome, p.cpf, p.email, p.telefone, p.funcao].some(
                        (valor) => valor.trim() !== '',
                      )}
                      maxLength={150}
                      value={p.nome}
                      onChange={(e) =>
                        setProponentes(
                          proponentes.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)),
                        )
                      }
                    />
                  </label>
                  <label>
                    CPF
                    <input
                      className={input}
                      required={[p.nome, p.cpf, p.email, p.telefone, p.funcao].some(
                        (valor) => valor.trim() !== '',
                      )}
                      inputMode="numeric"
                      maxLength={14}
                      value={p.cpf}
                      onChange={(e) =>
                        setProponentes(
                          proponentes.map((x, j) => (j === i ? { ...x, cpf: e.target.value } : x)),
                        )
                      }
                    />
                  </label>
                  <label>
                    E-mail
                    <input
                      className={input}
                      type="email"
                      required={
                        i === 0 &&
                        [p.nome, p.cpf, p.email, p.telefone, p.funcao].some(
                          (valor) => valor.trim() !== '',
                        )
                      }
                      value={p.email}
                      onChange={(e) =>
                        setProponentes(
                          proponentes.map((x, j) =>
                            j === i ? { ...x, email: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </label>
                  <label>
                    Telefone
                    <input
                      className={input}
                      value={p.telefone}
                      onChange={(e) =>
                        setProponentes(
                          proponentes.map((x, j) =>
                            j === i ? { ...x, telefone: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </label>
                  <label>
                    Função
                    <input
                      className={input}
                      value={p.funcao}
                      onChange={(e) =>
                        setProponentes(
                          proponentes.map((x, j) =>
                            j === i ? { ...x, funcao: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </label>
                  {i > 0 && (
                    <button
                      type="button"
                      className="text-left text-red-700 underline"
                      onClick={() => {
                        alterado.current = true;
                        setProponentes(proponentes.filter((_, j) => j !== i));
                      }}
                    >
                      Remover proponente
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                className="justify-self-start text-emerald-800 underline"
                onClick={() => setProponentes([...proponentes, pessoaVazia()])}
              >
                Adicionar proponente
              </button>
            </fieldset>
          )}
        </fieldset>
        <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-slate-200 pt-4">
          {etapa > 0 && (
            <button
              type="button"
              disabled={ocupado}
              onClick={() => {
                setErro('');
                setEtapa(etapa - 1);
              }}
              className="rounded-md border border-slate-300 px-4 py-2 font-semibold text-slate-700"
            >
              Voltar
            </button>
          )}
          <button
            type="submit"
            disabled={ocupado || (etapa === 0 && !editalId)}
            className="ml-auto rounded-md bg-emerald-800 px-5 py-2 font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"
          >
            {etapa === etapas.length - 1 ? 'Salvar' : 'Continuar'}
          </button>
        </div>
      </form>
    </section>
  );
}
