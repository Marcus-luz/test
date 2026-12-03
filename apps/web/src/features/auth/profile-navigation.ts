export type PortalProfile = 'PROPONENTE' | 'GESTOR' | 'AVALIADOR' | 'AUDITOR' | 'ADMINISTRADOR';

export type ProfileNavigationItem = {
  label: string;
  href?: string;
  available: boolean;
};

export const PROFILE_LABELS: Record<PortalProfile, string> = {
  PROPONENTE: 'Proponente',
  GESTOR: 'Gestor',
  AVALIADOR: 'Avaliador',
  AUDITOR: 'Auditor',
  ADMINISTRADOR: 'Administrador',
};

export const PROFILE_NAVIGATION: Record<PortalProfile, ProfileNavigationItem[]> = {
  PROPONENTE: [
    { label: 'Visão geral', href: '/painel', available: true },
    { label: 'Editais publicados', href: '/editais', available: true },
    { label: 'Minhas propostas', href: '/propostas', available: true },
    { label: 'Meus recursos', available: false },
  ],
  GESTOR: [
    { label: 'Visão geral', href: '/painel', available: true },
    { label: 'Editais', href: '/editais', available: true },
    { label: 'Propostas', available: false },
    { label: 'Resultados', available: false },
  ],
  AVALIADOR: [
    { label: 'Editais publicados', href: '/editais', available: true },
    { label: 'Visão geral', href: '/painel', available: true },
    { label: 'Minhas avaliações', available: false },
  ],
  AUDITOR: [
    { label: 'Editais publicados', href: '/editais', available: true },
    { label: 'Visão geral', href: '/painel', available: true },
    { label: 'Trilha de auditoria', available: false },
  ],
  ADMINISTRADOR: [
    { label: 'Editais publicados', href: '/editais', available: true },
    { label: 'Visão geral', href: '/painel', available: true },
    { label: 'Usuários e perfis', available: false },
  ],
};
