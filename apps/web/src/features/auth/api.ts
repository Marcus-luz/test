import type { ActiveRole, SessionResponse } from './types';
import type { AuthenticatedLayoutUser } from './authenticated-layout';

export class AuthApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'AuthApiError';
  }
}

const sessionPath = '/api/auth/session';
const sessionHeaders = { Accept: 'application/json' };
let pendingRefresh: Promise<boolean> | undefined;

async function refreshSession(): Promise<boolean> {
  if (!pendingRefresh) {
    const refresh = async () => {
      const response = await fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' });
      if (response.status === 401) return false;
      if (!response.ok) {
        throw new AuthApiError(
          'Não foi possível renovar sua sessão. Tente novamente.',
          response.status,
        );
      }
      return true;
    };

    // O servidor rotaciona o token de renovação, compartilhado entre abas.
    pendingRefresh = Promise.resolve(
      navigator.locks
        ? navigator.locks.request('pep-auth-refresh', async () => {
            const session = await fetch(sessionPath, { credentials: 'include', cache: 'no-store' });
            return session.ok || refresh();
          })
        : refresh(),
    ).finally(() => {
      pendingRefresh = undefined;
    });
  }
  return pendingRefresh;
}

export async function authenticatedFetch(path: string, init?: RequestInit): Promise<Response> {
  const options: RequestInit = { ...init, credentials: 'include' };
  let response = await fetch(path, options);
  if (response.status === 401 && !options.signal?.aborted && (await refreshSession())) {
    response = await fetch(path, options);
  }
  if (response.status === 401) {
    throw new AuthApiError('Sua sessão expirou. Entre novamente.', response.status);
  }
  return response;
}

export async function getSession(): Promise<SessionResponse> {
  const response = await authenticatedFetch(sessionPath, {
    headers: sessionHeaders,
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new AuthApiError('Não foi possível confirmar sua sessão.', response.status);
  }

  const session = (await response.json()) as SessionResponse;
  if (session.authenticated && !session.user) {
    throw new AuthApiError('O servidor retornou uma sessão sem identidade.');
  }
  return session;
}

export function toLayoutUser(
  sessionUser: NonNullable<SessionResponse['user']>,
): AuthenticatedLayoutUser {
  const roles: ActiveRole[] = ['PROPONENTE', 'GESTOR', 'AVALIADOR', 'AUDITOR', 'ADMINISTRADOR'];
  if (!roles.includes(sessionUser.activeRole as ActiveRole)) {
    throw new AuthApiError('A API retornou um perfil desconhecido. O acesso ao painel foi bloqueado.');
  }
  return { ...sessionUser, activeRole: sessionUser.activeRole as ActiveRole };
}

export async function logout(): Promise<void> {
  const response = await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new AuthApiError('Não foi possível encerrar a sessão.', response.status);
  }
}
