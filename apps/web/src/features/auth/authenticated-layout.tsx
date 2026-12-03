'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { PROFILE_LABELS, PROFILE_NAVIGATION, type PortalProfile } from './profile-navigation';

export type AuthenticatedLayoutUser = {
  name: string;
  email: string;
  activeRole: PortalProfile;
};

const PortalProfileContext = createContext<PortalProfile | null>(null);

export function usePortalProfile() {
  return useContext(PortalProfileContext);
}

type AuthenticatedLayoutProps = {
  children: ReactNode;
  user: AuthenticatedLayoutUser;
  onLogout?: () => void;
};

export function AuthenticatedLayout({ children, user, onLogout }: AuthenticatedLayoutProps) {
  const pathname = usePathname();
  const profile = user.activeRole;
  const navigation = PROFILE_NAVIGATION[profile];
  const [menuAberto, setMenuAberto] = useState(false);

  return (
    <div className="flex min-h-svh min-w-0 flex-col bg-slate-50 text-slate-900 lg:flex-row">
      <aside className="w-full shrink-0 border-b border-slate-200 bg-white lg:min-h-svh lg:w-64 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-4 py-4 sm:px-6">
          <div>
            <Link href="/painel" className="text-lg font-bold text-emerald-900">
              PampaTec
            </Link>
            <p className="mt-1 text-sm text-slate-600">Portal de Editais</p>
          </div>
          <button
            type="button"
            aria-controls="menu-perfil"
            aria-expanded={menuAberto}
            onClick={() => setMenuAberto(!menuAberto)}
            className="min-h-11 rounded-md border border-slate-300 px-4 text-sm font-medium lg:hidden"
          >
            {menuAberto ? 'Fechar menu' : 'Menu'}
          </button>
        </div>
        <nav
          id="menu-perfil"
          aria-label={`Navegação do perfil ${PROFILE_LABELS[profile]}`}
          className={`${menuAberto ? 'block' : 'hidden'} p-3 lg:block`}
        >
          <p className="px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
            {PROFILE_LABELS[profile]}
          </p>
          <ul className="flex flex-col gap-1">
            {navigation.map((item) => {
              const active =
                !!item.href && (pathname === item.href || pathname.startsWith(item.href + '/'));
              return (
                <li key={item.label} className="shrink-0">
                  {item.available && item.href ? (
                    <Link
                      aria-current={active ? 'page' : undefined}
                      className={`block rounded-md px-3 py-2 text-sm font-medium ${
                        active
                          ? 'bg-emerald-50 text-emerald-900'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                      href={item.href}
                      onClick={() => setMenuAberto(false)}
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <span
                      aria-disabled="true"
                      className="block rounded-md px-3 py-2 text-sm text-slate-500"
                      title="Disponível em uma etapa futura"
                    >
                      {item.label} <span className="text-xs">· Em breve</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4 md:px-8">
          <div>
            <p className="text-sm text-slate-600">Área autenticada</p>
            <h1 className="font-semibold">{PROFILE_LABELS[profile]}</h1>
          </div>
          <div className="flex min-w-0 max-w-full items-center gap-3">
            <div className="min-w-0 break-words text-right [overflow-wrap:anywhere]">
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="text-xs text-slate-600">{user.email}</p>
            </div>
            {onLogout && (
              <button
                className="min-h-11 shrink-0 rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50"
                onClick={onLogout}
                type="button"
              >
                Sair
              </button>
            )}
          </div>
        </header>
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <PortalProfileContext.Provider value={profile}>{children}</PortalProfileContext.Provider>
        </main>
      </div>
    </div>
  );
}
