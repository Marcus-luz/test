import { render, screen } from '@testing-library/react';
import { listarEditais } from './api';
import { EditalList } from './edital-list';
import type { Edital } from './types';

jest.mock('./api', () => ({
  listarEditais: jest.fn(),
}));

const edital = (titulo: string, situacao: Edital['situacao']): Edital => ({
  id: titulo,
  codigo: '186/2015',
  tipo: 'INCUBACAO',
  titulo,
  descricao: null,
  situacao,
  criadoEm: '2026-11-08T00:00:00.000Z',
});

describe('EditalList', () => {
  it('informa quando não há editais publicados', async () => {
    jest.mocked(listarEditais).mockResolvedValue([]);

    render(<EditalList />);

    expect(await screen.findByText('Nenhum edital publicado no momento.')).toBeInTheDocument();
  });

  it('exibe somente os editais publicados', async () => {
    jest.mocked(listarEditais).mockResolvedValue([
      edital('Edital publicado', 'PUBLICADO'),
      edital('Edital em rascunho', 'RASCUNHO'),
      edital('Edital suspenso', 'SUSPENSO'),
    ]);

    render(<EditalList />);

    expect(await screen.findByText('Edital publicado')).toBeInTheDocument();
    expect(screen.queryByText('Edital em rascunho')).not.toBeInTheDocument();
    expect(screen.queryByText('Edital suspenso')).not.toBeInTheDocument();
  });
});
