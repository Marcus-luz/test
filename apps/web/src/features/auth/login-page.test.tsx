import { fireEvent, render, screen } from '@testing-library/react';
import { LoginContent } from './login-content';

const replaceState = window.history.replaceState;

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn() }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

describe('LoginPage', () => {
  afterEach(() => {
    replaceState.call(window.history, null, '', '/');
  });

  it('oferece login pelo provedor real e é navegável por teclado', () => {
    render(<LoginContent />);

    const providerLink = screen.getByRole('link', { name: 'Entrar com Google' });
    expect(providerLink).toHaveAttribute('href', '/api/auth/google');

    providerLink.focus();
    expect(providerLink).toHaveFocus();
    fireEvent.keyDown(providerLink, { key: 'Enter' });
  });

  it('exibe uma falha recuperável retornada pelo provedor', () => {
    replaceState.call(window.history, null, '', '/login?reason=provider');

    render(<LoginContent />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível concluir o login pelo provedor. Tente novamente.',
    );
    expect(
      screen.getByRole('link', { name: 'Entrar com Google' }),
    ).toBeInTheDocument();
  });
});
