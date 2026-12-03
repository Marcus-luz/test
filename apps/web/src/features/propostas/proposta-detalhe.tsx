'use client';

import Link from 'next/link';
import { CheckCircle2, FileText } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { AuthApiError, authenticatedFetch } from '../auth/api';
import { PropostaRascunhoForm } from './proposta-rascunho-form';
import {
  areasTecnologicas,
  lerResposta,
  papeis,
  situacoes,
  type Documento,
  type PropostaDetalhada,
} from './propostas';

const acaoPrincipal =
  'rounded-md bg-emerald-800 px-4 py-2 font-semibold text-white hover:bg-emerald-900 disabled:opacity-50';
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function Dados({ campos }: { campos: [string, string | number | null | undefined][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {campos.map(([rotulo, valor]) => (
        <div key={rotulo} className="min-w-0">
          <dt className="text-sm font-medium text-slate-600">{rotulo}</dt>
          <dd className="mt-0.5 whitespace-pre-wrap break-words text-slate-900">
            {valor || valor === 0 ? valor : 'Não informado'}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function PropostaDetalhe({ id }: { id: string }) {
  const [proposta, setProposta] = useState<PropostaDetalhada | null>(null);
  const [editando, setEditando] = useState(false);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [ocupado, setOcupado] = useState<'anexo' | 'envio' | 'download' | null>(null);
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState<Error | null>(null);
  const url = `/api/propostas/${encodeURIComponent(id)}`;

  useEffect(() => {
    const controller = new AbortController();
    authenticatedFetch(url, { signal: controller.signal, cache: 'no-store' })
      .then((resposta) =>
        lerResposta<PropostaDetalhada>(resposta, 'Não foi possível abrir a proposta.'),
      )
      .then(setProposta)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setErro(cause instanceof Error ? cause : new Error('Não foi possível abrir a proposta.'));
        }
      });
    return () => controller.abort();
  }, [url]);

  const rascunho = proposta?.status === 'RASCUNHO';
  const associada = proposta?.edital.tipo === 'ASSOCIADA';
  const tipoAnexo = associada ? 'PROJETO_DE_PESQUISA' : 'PLANO_DE_NEGOCIOS';
  const nomeAnexo = associada ? 'Projeto de Pesquisa' : 'Plano de Negócios';
  const anexos = proposta?.documentos.filter(
    (doc) => doc.tipo === tipoAnexo && doc.nomeArquivo && !doc.expurgadoEm,
  );
  const anexoValido = anexos?.find(
    (doc) => doc.hashSha256 && ['RECEBIDO', 'VALIDO'].includes(doc.situacao),
  );
  const arquivoAtual = anexoValido ?? anexos?.[0];

  async function anexar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!proposta || !arquivo || ocupado) return;
    const formulario = event.currentTarget;
    setErro(null);
    setOcupado('anexo');
    const dados = new FormData();
    dados.set('versao', String(proposta.versao));
    dados.set('tipo', tipoAnexo);
    dados.set('descricao', nomeAnexo);
    dados.set('arquivo', arquivo);
    if (arquivoAtual) dados.set('substituirId', arquivoAtual.id);

    try {
      const response = await authenticatedFetch(`${url}/documentos`, {
        method: 'POST',
        body: dados,
      });
      const { documento, versao } = await lerResposta<{ documento: Documento; versao: number }>(
        response,
        'Não foi possível anexar o PDF.',
      );
      setProposta({
        ...proposta,
        versao,
        documentos: [
          ...proposta.documentos.filter((doc) => doc.id !== arquivoAtual?.id),
          documento,
        ],
      });
      setArquivo(null);
      formulario.reset();
    } catch (cause) {
      setErro(cause instanceof Error ? cause : new Error('Não foi possível anexar o PDF.'));
    } finally {
      setOcupado(null);
    }
  }

  async function submeter() {
    if (!proposta || !rascunho || !anexoValido || ocupado) return;
    setErro(null);
    setOcupado('envio');
    try {
      const response = await authenticatedFetch(`${url}/submissao`, { method: 'POST' });
      const { status, protocolo, submetidaEm, mensagem } = await lerResposta<
        Pick<PropostaDetalhada, 'status' | 'protocolo' | 'submetidaEm'> & { mensagem: string }
      >(response, 'Não foi possível submeter a proposta.');
      setProposta({ ...proposta, status, protocolo, submetidaEm });
      setConfirmacao(mensagem);

      const atualizada = await authenticatedFetch(url, { cache: 'no-store' });
      setProposta(
        await lerResposta<PropostaDetalhada>(
          atualizada,
          'Não foi possível atualizar a visualização.',
        ),
      );
    } catch (cause) {
      setErro(cause instanceof Error ? cause : new Error('Não foi possível submeter a proposta.'));
    } finally {
      setOcupado(null);
    }
  }

  async function baixar(doc: Documento) {
    if (!doc.nomeArquivo || ocupado) return;
    setErro(null);
    setOcupado('download');
    try {
      const response = await authenticatedFetch(
        `${url}/documentos/${encodeURIComponent(doc.id)}/arquivo`,
      );
      if (!response.ok) await lerResposta(response, 'Não foi possível baixar o PDF.');
      const downloadUrl = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = doc.nomeArquivo;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1_000);
    } catch (cause) {
      setErro(cause instanceof Error ? cause : new Error('Não foi possível baixar o PDF.'));
    } finally {
      setOcupado(null);
    }
  }

  if (editando && proposta && rascunho) return <PropostaRascunhoForm proposta={proposta} />;

  return (
    <section className="mx-auto max-w-3xl space-y-5">
      <Link
        href={rascunho || !proposta ? '/propostas' : '/propostas?filtro=submetidas'}
        className="font-medium text-emerald-800 underline"
      >
        Voltar a Minhas propostas
      </Link>
      {confirmacao && (
        <div
          role="status"
          className="flex gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-900"
        >
          <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="font-semibold">{confirmacao}</p>
            <p className="mt-1 text-sm">Acompanhe o andamento em Minhas propostas.</p>
          </div>
        </div>
      )}
      {erro && (
        <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-800">
          {erro.message}
          {erro instanceof AuthApiError && erro.status === 401 && (
            <>
              {' '}
              <Link href="/login?reason=expired" className="font-semibold underline">
                Entrar novamente
              </Link>
            </>
          )}
        </p>
      )}
      {!proposta && !erro && <p role="status">Carregando proposta…</p>}
      {proposta && (
        <>
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="min-w-0 break-words text-2xl font-bold text-slate-900">
                {proposta.titulo}
              </h2>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-900">
                {situacoes[proposta.status] ?? proposta.status}
              </span>
            </div>
            <Dados
              campos={[
                ['Edital', `${proposta.edital.codigo} — ${proposta.edital.titulo}`],
                ...(proposta.protocolo
                  ? [['Protocolo', proposta.protocolo] as [string, string]]
                  : []),
                ...(proposta.submetidaEm
                  ? [
                      [
                        'Data de submissão',
                        new Date(proposta.submetidaEm).toLocaleString('pt-BR'),
                      ] as [string, string],
                    ]
                  : []),
              ]}
            />
            <div>
              <h3 className="text-sm font-medium text-slate-600">Resumo</h3>
              <p className="mt-1 whitespace-pre-wrap break-words">
                {proposta.resumo || 'Não informado'}
              </p>
            </div>
            {!rascunho && (
              <p className="text-sm text-slate-600">Proposta disponível para consulta.</p>
            )}
          </div>

          {rascunho && (
            <div className="space-y-4 rounded-xl border border-emerald-200 bg-white p-5 sm:p-6">
              <h3 className="text-lg font-semibold">Submissão</h3>
              <p className="text-sm text-slate-600">
                Preencha a área tecnológica, os dados da organização e do responsável, e anexe o PDF
                exigido. Após o envio, a proposta ficará disponível somente para consulta.
              </p>
              <form onSubmit={anexar} className="flex flex-wrap items-end gap-3">
                <label className="min-w-0 grow text-sm font-medium">
                  {nomeAnexo} (PDF)
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    required
                    disabled={!!ocupado}
                    onChange={(event) => setArquivo(event.target.files?.[0] ?? null)}
                    className="mt-1 block w-full rounded-md border border-slate-300 p-2 text-sm"
                  />
                </label>
                <button
                  type="submit"
                  disabled={!arquivo || !!ocupado}
                  className="rounded-md border border-slate-300 px-4 py-2 font-semibold disabled:opacity-50"
                >
                  {ocupado === 'anexo'
                    ? 'Anexando…'
                    : arquivoAtual
                      ? 'Substituir PDF'
                      : 'Anexar PDF'}
                </button>
              </form>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={!!ocupado}
                  onClick={() => setEditando(true)}
                  className="cursor-pointer rounded-md border border-slate-300 px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Editar rascunho
                </button>
                <button
                  type="button"
                  disabled={!!ocupado || !anexoValido || !!arquivo}
                  onClick={() => void submeter()}
                  className={acaoPrincipal}
                >
                  {ocupado === 'envio' ? 'Submetendo…' : 'Submeter para análise'}
                </button>
              </div>
            </div>
          )}

          <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <section>
              <h3 className="mb-3 text-lg font-semibold">Tecnologia e impacto</h3>
              <Dados
                campos={[
                  [
                    'Área tecnológica',
                    areasTecnologicas[proposta.areaTecnologica ?? ''] ?? proposta.areaTecnologica,
                  ],
                  ['Número de empregos', proposta.potencialEmpregos],
                  [
                    'Renda mensal potencial',
                    proposta.rendaPotencialMensal &&
                      moeda.format(Number(proposta.rendaPotencialMensal)),
                  ],
                  [
                    'Investimento previsto',
                    proposta.investimentoPrevisto &&
                      moeda.format(Number(proposta.investimentoPrevisto)),
                  ],
                ]}
              />
            </section>
            <section className="border-t border-slate-200 pt-5">
              <h3 className="mb-3 text-lg font-semibold">Organização</h3>
              {proposta.organizacao ? (
                <Dados
                  campos={[
                    ['Nome do empreendimento', proposta.organizacao.nome],
                    ['Nome fantasia', proposta.organizacao.nomeFantasia],
                    ['CNPJ', proposta.organizacao.cnpj],
                    ['Área de atuação', proposta.organizacao.areaAtuacao],
                    ['Município', proposta.organizacao.municipio],
                    ['UF', proposta.organizacao.uf],
                    ['Site', proposta.organizacao.site],
                  ]}
                />
              ) : (
                <p className="text-sm text-slate-600">Nenhuma organização informada.</p>
              )}
            </section>
            <section className="border-t border-slate-200 pt-5">
              <h3 className="mb-3 text-lg font-semibold">Proponentes</h3>
              {proposta.proponentes.length ? (
                <ul className="space-y-3">
                  {proposta.proponentes.map((pessoa) => (
                    <li key={pessoa.id} className="rounded-lg bg-slate-50 p-4">
                      <p className="mb-3 break-words font-semibold">
                        {pessoa.nome} · {papeis[pessoa.papel]}
                      </p>
                      <Dados
                        campos={[
                          ['CPF', pessoa.cpf],
                          ['E-mail', pessoa.email],
                          ['Telefone', pessoa.telefone],
                          ['Função', pessoa.funcao],
                        ]}
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-600">Nenhum proponente informado.</p>
              )}
            </section>
            {!!Object.keys(proposta.plano ?? {}).length && proposta.plano && (
              <section className="border-t border-slate-200 pt-5">
                <h3 className="mb-3 text-lg font-semibold">Plano de Negócios estruturado</h3>
                <Dados
                  campos={Object.entries(proposta.plano).map(([campo, valor]) => [
                    campo
                      .replace(/[A-Z]/g, (letra) => ` ${letra.toLowerCase()}`)
                      .replace(/^./, (letra) => letra.toUpperCase()),
                    campo === 'estagio' ? valor?.toLowerCase().replaceAll('_', ' ') : valor,
                  ])}
                />
              </section>
            )}
            <section className="border-t border-slate-200 pt-5">
              <h3 className="mb-3 text-lg font-semibold">Documentos</h3>
              {proposta.documentos.length ? (
                <ul className="space-y-2">
                  {proposta.documentos.map((doc) => (
                    <li key={doc.id} className="flex items-start gap-3 rounded-lg bg-slate-50 p-3">
                      <FileText
                        aria-hidden="true"
                        className="mt-0.5 size-5 shrink-0 text-emerald-800"
                      />
                      <div className="min-w-0">
                        <p className="break-words font-medium">{doc.descricao}</p>
                        {doc.nomeArquivo && !doc.expurgadoEm ? (
                          <button
                            type="button"
                            disabled={!!ocupado}
                            onClick={() => void baixar(doc)}
                            className="break-all text-left text-sm text-emerald-800 underline disabled:opacity-50"
                          >
                            Baixar {doc.nomeArquivo}
                          </button>
                        ) : (
                          <p className="text-sm text-slate-600">Arquivo indisponível</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-600">Nenhum documento anexado.</p>
              )}
            </section>
          </div>
        </>
      )}
    </section>
  );
}
