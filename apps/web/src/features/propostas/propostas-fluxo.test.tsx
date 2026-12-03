import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PropostaDetalhe } from './proposta-detalhe';
import { PropostaRascunhoForm } from './proposta-rascunho-form';
import type { Documento, Edital, PropostaDetalhada } from './propostas';

const mockReplace = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

const edital: Edital = {
  id: 'edital',
  codigo: '001',
  titulo: 'Edital de teste',
  situacao: 'PUBLICADO',
  tipo: 'ASSOCIADA',
};

const rascunho: PropostaDetalhada = {
  id: 'rascunho',
  editalId: edital.id,
  edital,
  titulo: 'Monitor ambiental',
  resumo: 'Sensores para monitorar a água.',
  status: 'RASCUNHO',
  versao: 2,
  atualizadoEm: '2026-12-02T12:00:00.000Z',
  submetidaEm: null,
  protocolo: null,
  areaTecnologica: 'HARDWARE',
  potencialEmpregos: 0,
  rendaPotencialMensal: null,
  investimentoPrevisto: null,
  organizacao: {
    nome: 'Empreendimento de teste',
    nomeFantasia: '',
    cnpj: '',
    areaAtuacao: '',
    municipio: '',
    uf: '',
    site: '',
  },
  proponentes: [
    {
      id: 'responsavel',
      papel: 'RESPONSAVEL',
      nome: 'Proponente de teste',
      cpf: '52998224725',
      email: 'proponente@example.org',
      telefone: '',
      funcao: '',
    },
  ],
  documentos: [],
  plano: null,
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

afterEach(() => {
  jest.restoreAllMocks();
  mockReplace.mockClear();
});

it('mantém os dados entre etapas e salva um rascunho somente na última etapa', async () => {
  const fetchMock = jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(json([edital]))
    .mockResolvedValueOnce(json({ id: rascunho.id, versao: 1 }, 201))
    .mockResolvedValueOnce(json({ versao: 2 }));

  render(<PropostaRascunhoForm />);

  await screen.findByRole('option', { name: '001 — Edital de teste' });
  fireEvent.change(screen.getByLabelText('Edital publicado'), { target: { value: edital.id } });
  fireEvent.change(screen.getByLabelText('Título da proposta'), {
    target: { value: rascunho.titulo },
  });
  fireEvent.change(screen.getByLabelText('Resumo'), { target: { value: rascunho.resumo } });
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  fireEvent.change(screen.getByLabelText('Área tecnológica'), { target: { value: 'HARDWARE' } });
  fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
  expect(screen.getByLabelText('Resumo')).toHaveValue(rascunho.resumo);
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  expect(screen.getByLabelText('Área tecnológica')).toHaveValue('HARDWARE');
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  fireEvent.change(screen.getByLabelText('Nome do empreendimento'), {
    target: { value: rascunho.organizacao?.nome },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
  const [responsavel] = rascunho.proponentes;
  fireEvent.change(screen.getByLabelText('Nome'), { target: { value: responsavel.nome } });
  fireEvent.change(screen.getByLabelText('CPF'), { target: { value: responsavel.cpf } });
  fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: responsavel.email } });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));

  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/propostas?rascunho=salvo'));
  expect(fetchMock).toHaveBeenNthCalledWith(
    2,
    '/api/propostas',
    expect.objectContaining({ method: 'POST' }),
  );
  expect(fetchMock.mock.calls[2][0]).toBe('/api/propostas/rascunho');
  const dados = JSON.parse(String(fetchMock.mock.calls[2][1]?.body));
  expect(dados).toMatchObject({
    versao: 1,
    titulo: rascunho.titulo,
    resumo: rascunho.resumo,
    areaTecnologica: 'HARDWARE',
    organizacao: { nome: rascunho.organizacao?.nome },
    proponentes: [{ papel: 'RESPONSAVEL', email: responsavel.email }],
  });
});

it('anexa o PDF exigido e mostra o protocolo e os dados somente para leitura após submissão', async () => {
  const documento: Documento = {
    id: 'pdf',
    tipo: 'PROJETO_DE_PESQUISA',
    descricao: 'Projeto de Pesquisa',
    nomeArquivo: 'projeto.pdf',
    hashSha256: 'a'.repeat(64),
    expurgadoEm: null,
    situacao: 'RECEBIDO',
  };
  const confirmacao = {
    status: 'SUBMETIDA',
    protocolo: 'PEP-2026-AABBCCDD',
    submetidaEm: rascunho.atualizadoEm,
    mensagem: 'Proposta submetida com sucesso.',
  };
  const fetchMock = jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(json(rascunho))
    .mockResolvedValueOnce(json({ documento, versao: 3 }, 201))
    .mockResolvedValueOnce(json(confirmacao, 201))
    .mockResolvedValueOnce(json({ ...rascunho, ...confirmacao, documentos: [documento] }));

  render(<PropostaDetalhe id={rascunho.id} />);
  const envio = await screen.findByRole('button', { name: 'Submeter para análise' });
  expect(envio).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Projeto de Pesquisa (PDF)'), {
    target: { files: [new File(['%PDF-'], 'projeto.pdf', { type: 'application/pdf' })] },
  });
  fireEvent.submit(screen.getByRole('button', { name: 'Anexar PDF' }).closest('form')!);
  await waitFor(() => expect(envio).toBeEnabled());
  const dados = fetchMock.mock.calls[1][1]?.body as FormData;
  expect(dados.get('versao')).toBe('2');
  expect(dados.get('tipo')).toBe('PROJETO_DE_PESQUISA');
  expect(dados.has('substituirId')).toBe(false);
  fireEvent.click(envio);

  expect(await screen.findByRole('status')).toHaveTextContent(confirmacao.mensagem);
  expect(screen.getByText('Em revisão')).toBeInTheDocument();
  expect(screen.getByText(confirmacao.protocolo)).toBeInTheDocument();
  expect(screen.getByText(rascunho.resumo!)).toBeInTheDocument();
  expect(screen.getByText('Proponente de teste · Responsável')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Baixar projeto.pdf' })).toBeEnabled();
  expect(screen.queryByRole('button', { name: 'Editar rascunho' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Submeter para análise' })).not.toBeInTheDocument();
  expect(fetchMock).toHaveBeenNthCalledWith(
    3,
    '/api/propostas/rascunho/submissao',
    expect.objectContaining({ method: 'POST' }),
  );
});
