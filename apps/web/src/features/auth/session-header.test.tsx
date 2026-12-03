import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { SessionHeader } from './session-header';
import { authenticatedFetch } from './api';

function mockResponse(body: unknown, status: number): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe('SessionHeader', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('mostra a identidade e o papel confirmados pelo servidor e permite sair', async () => {
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(
        mockResponse(
          {
            authenticated: true,
            user: { name: 'Ana Silva', email: 'ana@pampatec.edu.br', activeRole: 'GESTOR' },
          },
          200,
        ),
      )
      .mockResolvedValueOnce(mockResponse(null, 204));

    render(<SessionHeader />);

    expect(await screen.findByText('Ana Silva')).toBeInTheDocument();
    expect(screen.getByText('ana@pampatec.edu.br · Papel ativo: GESTOR')).toBeInTheDocument();

    const logout = screen.getByRole('button', { name: 'Sair' });
    logout.focus();
    expect(logout).toHaveFocus();
    fireEvent.click(logout);

    await waitFor(() => expect(screen.getByRole('link', { name: 'Entrar' })).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/logout',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('orienta o retorno após sessão expirada sem autenticar localmente', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(mockResponse({ message: 'expired' }, 401));

    render(<SessionHeader />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Sua sessão expirou');
    expect(screen.getByRole('link', { name: 'Entrar novamente' })).toHaveAttribute(
      'href',
      '/login?reason=expired',
    );
  });
});

describe('authenticatedFetch', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renova uma única vez para requisições simultâneas e repete o envio do rascunho', async () => {
    const rascunho = { method: 'POST', body: JSON.stringify({ titulo: 'Minha proposta' }) };
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(mockResponse(null, 401))
      .mockResolvedValueOnce(mockResponse(null, 401))
      .mockResolvedValueOnce(mockResponse(null, 204))
      .mockResolvedValueOnce(mockResponse({ id: 'rascunho' }, 201))
      .mockResolvedValueOnce(mockResponse([], 200));

    await Promise.all([
      authenticatedFetch('/api/propostas', rascunho),
      authenticatedFetch('/api/propostas/minhas'),
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(5);
    expect(fetchMock).toHaveBeenNthCalledWith(3, '/api/auth/refresh', {
      method: 'POST',
      credentials: 'include',
    });
    expect(fetchMock.mock.calls[3]).toEqual(fetchMock.mock.calls[0]);
    expect(fetchMock.mock.calls[4]).toEqual(fetchMock.mock.calls[1]);
  });

  it('mantém a resposta de acesso proibido sem tentar renovar a sessão', async () => {
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(mockResponse(null, 403));

    await expect(authenticatedFetch('/api/propostas')).resolves.toHaveProperty('status', 403);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
