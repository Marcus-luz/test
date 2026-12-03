export type ActiveRole = 'PROPONENTE' | 'GESTOR' | 'AVALIADOR' | 'AUDITOR' | 'ADMINISTRADOR';
export type AuthenticatedUser = {
  name: string;
  email: string;
  activeRole: string;
};

export type SessionResponse = {
  authenticated: boolean;
  user?: AuthenticatedUser;
};

