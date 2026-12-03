import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { RegistroDto } from './registro.dto';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { IsNull, Repository } from 'typeorm';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { ACESSO_PADRAO_SEGUNDOS, RENOVACAO_PADRAO_DIAS, numeroPositivo } from './auth.constants';
import { RefreshToken } from './entities/refresh-token.entity';
import { EventosSegurancaService } from '../auditoria/eventos-seguranca.service';
import { ResultadoEventoSeguranca } from '../auditoria/entities/evento-seguranca.entity';

export type Sessao = { accessToken: string; refreshToken: string };
export type MetadadosAcesso = {
  enderecoIp?: string | null;
  agenteUsuario?: string | null;
};

const MENSAGEM_SESSAO_ENCERRADA = 'Sua sessão foi encerrada. Faça login novamente.';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  readonly duracaoAcessoMs: number;
  readonly duracaoRenovacaoMs: number;

  constructor(
    @InjectRepository(Usuario)
    private readonly usuarios: Repository<Usuario>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokens: Repository<RefreshToken>,
    private readonly jwt: JwtService,
    private readonly eventosSeguranca: EventosSegurancaService,
    config: ConfigService,
  ) {
    const segundos = numeroPositivo(
      config.get<string>('JWT_ACCESS_EXPIRES_SECONDS'),
      ACESSO_PADRAO_SEGUNDOS,
    );
    const dias = numeroPositivo(config.get<string>('JWT_REFRESH_DAYS'), RENOVACAO_PADRAO_DIAS);
    this.duracaoAcessoMs = segundos * 1000;
    this.duracaoRenovacaoMs = dias * 24 * 60 * 60 * 1000;
  }

  async validarOuCriarUsuario(dados: {
    googleSub: string;
    email: string;
    nome: string;
  }): Promise<Usuario> {
    let usuario = await this.usuarios.findOne({ where: { googleSub: dados.googleSub } });

    if (!usuario) {
      usuario = await this.usuarios.findOne({ where: { email: dados.email } });
      if (usuario?.googleSub && usuario.googleSub !== dados.googleSub) {
        throw new UnauthorizedException('Esta conta já está vinculada a outra identidade Google.');
      }
    }

    if (!usuario) {
      return this.usuarios.create({
        googleSub: dados.googleSub,
        email: dados.email,
        nome: dados.nome,
        perfilCodigo: 'PROPONENTE',
        ativo: true,
      });
    } else {
      usuario.googleSub = dados.googleSub;
    }

    if (!usuario.ativo) throw new UnauthorizedException('Esta conta está desativada.');
    return this.usuarios.save(usuario);
  }

  static gerarHashSenha(senha: string): string {
    const salt = randomBytes(16).toString('hex');
    const derivado = scryptSync(senha, salt, 64).toString('hex');
    return `${salt}:${derivado}`;
  }

  prepararRegistro(usuario: Usuario) {
    return this.jwt.signAsync(
      {
        purpose: 'registro',
        nome: usuario.nome,
        email: usuario.email,
        googleSub: usuario.googleSub,
      },
      { expiresIn: 600 },
    );
  }

  async identidadeRegistro(token?: string) {
    if (!token) throw new UnauthorizedException('Inicie o cadastro pelo Google novamente.');
    try {
      const dados = await this.jwt.verifyAsync<{
        purpose: string;
        nome: string;
        email: string;
        googleSub: string;
      }>(token);
      if (dados.purpose !== 'registro' || !dados.googleSub) throw new Error();
      return dados;
    } catch {
      throw new UnauthorizedException('Cadastro expirado. Entre com o Google novamente.');
    }
  }

  async registrar(dto: RegistroDto, token?: string) {
    const google = token ? await this.identidadeRegistro(token) : null;
    if (!google && !dto.password) throw new BadRequestException('Informe uma senha.');
    const email = google?.email ?? dto.email.trim().toLowerCase();
    try {
      return await this.usuarios.save(
        this.usuarios.create({
          nome: dto.nome.trim(),
          email,
          googleSub: google?.googleSub ?? null,
          senhaHash: dto.password ? AuthService.gerarHashSenha(dto.password) : null,
          perfilCodigo: 'PROPONENTE',
          ativo: true,
        }),
      );
    } catch (erro) {
      if ((erro as { code?: string }).code === '23505')
        throw new ConflictException('Este e-mail já possui uma conta. Faça login.');
      throw erro;
    }
  }

  private verificarSenha(senha: string, armazenado: string | null): boolean {
    if (!armazenado) return false;
    const [salt, hashEsperado] = armazenado.split(':');
    if (!salt || !hashEsperado) return false;
    const derivado = scryptSync(senha, salt, 64);
    const esperadoBuf = Buffer.from(hashEsperado, 'hex');
    if (derivado.length !== esperadoBuf.length) return false;
    return timingSafeEqual(derivado, esperadoBuf);
  }

  async loginComCredenciais(
    emailBruto: string,
    senha: string,
    meta?: MetadadosAcesso,
  ): Promise<Usuario> {
    const email = emailBruto.trim().toLowerCase();
    const usuario = await this.usuarios
      .createQueryBuilder('u')
      .addSelect('u.senhaHash')
      .where('LOWER(u.email) = :email', { email })
      .getOne();

    if (!usuario || !this.verificarSenha(senha, usuario.senhaHash)) {
      await this.registrarFalhaLogin('credenciais_invalidas', {
        ...meta,
        usuarioId: usuario?.id ?? null,
      });
      throw new UnauthorizedException('Email ou senha inválidos.');
    }

    if (!usuario.ativo) {
      await this.registrarFalhaLogin('conta_inativa', {
        ...meta,
        usuarioId: usuario.id,
        bloqueado: true,
      });
      throw new UnauthorizedException('Esta conta está desativada.');
    }

    return usuario;
  }

  async registrarLoginSucesso(usuarioId: string, meta?: MetadadosAcesso): Promise<void> {
    await this.eventosSeguranca.registrar({
      tipo: 'LOGIN',
      resultado: ResultadoEventoSeguranca.SUCESSO,
      usuarioId,
      enderecoIp: meta?.enderecoIp,
      agenteUsuario: meta?.agenteUsuario,
    });
  }

  async registrarFalhaLogin(
    motivo: string,
    meta?: MetadadosAcesso & { usuarioId?: string | null; bloqueado?: boolean },
  ): Promise<void> {
    this.logger.warn(`Falha de login (${motivo})`);
    await this.eventosSeguranca.registrar({
      tipo: 'LOGIN_FALHA',
      resultado: meta?.bloqueado
        ? ResultadoEventoSeguranca.BLOQUEADO
        : ResultadoEventoSeguranca.FALHA,
      usuarioId: meta?.usuarioId ?? null,
      enderecoIp: meta?.enderecoIp,
      agenteUsuario: meta?.agenteUsuario,
    });
  }

  async emitirSessao(usuario: Usuario, familiaId: string = randomUUID()): Promise<Sessao> {
    const refreshToken = randomBytes(48).toString('base64url');
    await this.refreshTokens.save(
      this.refreshTokens.create({
        usuarioId: usuario.id,
        familiaId,
        tokenHash: this.hash(refreshToken),
        expiraEm: new Date(Date.now() + this.duracaoRenovacaoMs),
        revogadoEm: null,
      }),
    );
    return { accessToken: await this.assinarAcesso(usuario), refreshToken };
  }

  async renovar(tokenBruto: string, meta?: MetadadosAcesso): Promise<Sessao> {
    const atual = await this.refreshTokens.findOne({
      where: { tokenHash: this.hash(tokenBruto) },
    });
    if (!atual) {
      await this.eventosSeguranca.registrar({
        tipo: 'REFRESH_FALHA',
        resultado: ResultadoEventoSeguranca.FALHA,
        ...meta,
      });
      throw new UnauthorizedException(MENSAGEM_SESSAO_ENCERRADA);
    }

    if (atual.revogadoEm) {
      await this.revogarFamilia(atual.familiaId);
      this.logger.warn(
        `Refresh token reutilizado: sessões da família ${atual.familiaId} encerradas (usuário ${atual.usuarioId})`,
      );
      await this.eventosSeguranca.registrar({
        tipo: 'REFRESH_TOKEN_REUTILIZADO',
        resultado: ResultadoEventoSeguranca.BLOQUEADO,
        usuarioId: atual.usuarioId,
        ...meta,
      });
      throw new UnauthorizedException(MENSAGEM_SESSAO_ENCERRADA);
    }

    if (atual.expiraEm.getTime() <= Date.now()) {
      await this.eventosSeguranca.registrar({
        tipo: 'REFRESH_FALHA',
        resultado: ResultadoEventoSeguranca.FALHA,
        usuarioId: atual.usuarioId,
        ...meta,
      });
      throw new UnauthorizedException('Sua sessão expirou. Faça login novamente.');
    }

    const usuario = await this.usuarios.findOne({ where: { id: atual.usuarioId } });
    if (!usuario?.ativo) {
      await this.revogarFamilia(atual.familiaId);
      await this.eventosSeguranca.registrar({
        tipo: 'REFRESH_FALHA',
        resultado: ResultadoEventoSeguranca.BLOQUEADO,
        usuarioId: atual.usuarioId,
        ...meta,
      });
      throw new UnauthorizedException('Esta conta está desativada.');
    }

    const resultado = await this.refreshTokens.update(
      { id: atual.id, revogadoEm: IsNull() },
      { revogadoEm: new Date() },
    );
    if (resultado.affected !== 1) {
      await this.revogarFamilia(atual.familiaId);
      await this.eventosSeguranca.registrar({
        tipo: 'REFRESH_TOKEN_REUTILIZADO',
        resultado: ResultadoEventoSeguranca.BLOQUEADO,
        usuarioId: atual.usuarioId,
        ...meta,
      });
      throw new UnauthorizedException(MENSAGEM_SESSAO_ENCERRADA);
    }

    this.logger.log(`Sessão renovada: usuário ${usuario.id}`);
    return this.emitirSessao(usuario, atual.familiaId);
  }

  async encerrarSessao(tokenBruto: string | undefined, meta?: MetadadosAcesso): Promise<void> {
    if (!tokenBruto) return;
    const atual = await this.refreshTokens.findOne({
      where: { tokenHash: this.hash(tokenBruto) },
    });
    if (atual) {
      await this.revogarFamilia(atual.familiaId);
      this.logger.log(`Sessão encerrada: usuário ${atual.usuarioId}`);
      await this.eventosSeguranca.registrar({
        tipo: 'LOGOUT',
        resultado: ResultadoEventoSeguranca.SUCESSO,
        usuarioId: atual.usuarioId,
        ...meta,
      });
    }
  }

  private assinarAcesso(usuario: Usuario): Promise<string> {
    return this.jwt.signAsync({
      sub: usuario.id,
      email: usuario.email,
      nome: usuario.nome,
      activeRole: usuario.perfilCodigo,
    });
  }

  private async revogarFamilia(familiaId: string): Promise<void> {
    await this.refreshTokens.update(
      { familiaId, revogadoEm: IsNull() },
      { revogadoEm: new Date() },
    );
  }

  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
