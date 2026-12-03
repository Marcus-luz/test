import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';

jest.mock('@nestjs/jwt', () => {
  const jwt = jest.requireActual('jsonwebtoken');
  return {
    JwtService: class {
      constructor(private readonly options: { secret: string }) {}
      async signAsync(payload: object) { return jwt.sign(payload, this.options.secret, { expiresIn: 600 }); }
      async verifyAsync(token: string) { return jwt.verify(token, this.options.secret); }
    },
  };
});

describe('Registro de conta', () => {
  const criar = (dados: object) => ({ ...dados });
  let usuarios: { findOne: jest.Mock; create: jest.Mock; save: jest.Mock };
  let service: AuthService;
  beforeEach(() => {
    usuarios = { findOne: jest.fn().mockResolvedValue(null), create: jest.fn(criar), save: jest.fn(async dados => ({ id: 'novo', ...dados })) };
    service = new AuthService(usuarios as never, {} as never,
      new JwtService({ secret: 'segredo-exclusivo-dos-testes' }), {} as never, new ConfigService());
  });

  it('aguarda confirmação antes de persistir uma identidade Google nova', async () => {
    const pessoa = await service.validarOuCriarUsuario({ nome: 'Ana', email: 'ana@example.com', googleSub: 'google-1' });
    expect(usuarios.save).not.toHaveBeenCalled();
    const token = await service.prepararRegistro(pessoa);
    const conta = await service.registrar({ nome: 'Ana Silva', email: 'outro@example.com' }, token);
    expect(conta.email).toBe('ana@example.com');
    expect(conta.perfilCodigo).toBe('PROPONENTE');
    expect(conta.googleSub).toBe('google-1');
  });

  it('rejeita cadastro Google com token adulterado', async () => {
    await expect(service.registrar({ nome: 'Ana', email: 'ana@example.com' }, 'adulterado')).rejects.toMatchObject({ status: 401 });
    expect(usuarios.save).not.toHaveBeenCalled();
  });

  it('exige senha no cadastro por credenciais e armazena o hash', async () => {
    await expect(service.registrar({ nome: 'Ana', email: 'ana@example.com' })).rejects.toMatchObject({ status: 400 });
    await service.registrar({ nome: 'Ana', email: 'ana@example.com', password: 'senha-teste-123' });
    const dados = usuarios.save.mock.calls[0][0];
    expect(dados.senhaHash).toMatch(/^[0-9a-f]+:[0-9a-f]+$/);
    expect(dados.senhaHash).not.toBe('senha-teste-123');
    expect(dados.perfilCodigo).toBe('PROPONENTE');
  });
});
