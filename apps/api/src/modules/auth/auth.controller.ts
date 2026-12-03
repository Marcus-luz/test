import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RegistroDto } from './registro.dto';
import type { CookieOptions, Request, Response } from 'express';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { CAMINHO_COOKIE_RENOVACAO, COOKIE_ACESSO, COOKIE_RENOVACAO } from './auth.constants';
import { AuthService, type Sessao } from './auth.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { EventosSegurancaService } from '../auditoria/eventos-seguranca.service';
import { ResultadoEventoSeguranca } from '../auditoria/entities/evento-seguranca.entity';

type OAuthRequest = Request & { user: Usuario };
type SessionRequest = Request & {
  user: Pick<Usuario, 'nome' | 'email'> & { activeRole: Usuario['perfilCodigo'] };
};

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly eventosSeguranca: EventosSegurancaService,
  ) {}

  @Get('google')
  @UseGuards(AuthGuard('google'))
  async googleAuth() {}

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleAuthRedirect(@Req() req: OAuthRequest, @Res() res: Response): Promise<void> {
    if (!req.user.id) {
      res.cookie(
        'registro_google',
        await this.authService.prepararRegistro(req.user),
        this.opcoesCookie(600000, '/api/auth'),
      );
      res.redirect((process.env.WEB_ORIGIN ?? 'http://localhost:3000') + '/registro?google=1');
      return;
    }
    const meta = EventosSegurancaService.extrairMetadadosRequest(req);
    const sessao = await this.authService.emitirSessao(req.user);
    await this.authService.registrarLoginSucesso(req.user.id, meta);
    this.definirCookies(res, sessao);
    res.redirect((process.env.WEB_ORIGIN ?? 'http://localhost:3000') + '/painel');
  }

  @Get('registro/google')
  async dadosRegistro(@Req() req: Request) {
    const { nome, email } = await this.authService.identidadeRegistro(
      this.lerCookie(req, 'registro_google'),
    );
    return { nome, email };
  }

  @Post('registro')
  async registrar(@Body() dto: RegistroDto, @Req() req: Request, @Res() res: Response) {
    const usuario = await this.authService.registrar(dto, this.lerCookie(req, 'registro_google'));
    const sessao = await this.authService.emitirSessao(usuario);
    await this.authService.registrarLoginSucesso(
      usuario.id,
      EventosSegurancaService.extrairMetadadosRequest(req),
    );
    this.definirCookies(res, sessao);
    res.clearCookie('registro_google', { path: '/api/auth' });
    res.status(201).json({ authenticated: true });
  }

  @Get('session')
  @UseGuards(JwtAuthGuard)
  getSession(@Req() req: SessionRequest) {
    return {
      authenticated: true,
      user: {
        name: req.user.nome,
        email: req.user.email,
        activeRole: req.user.activeRole,
      },
    };
  }

  @Post('refresh')
  async renovar(@Req() req: Request, @Res() res: Response): Promise<void> {
    const meta = EventosSegurancaService.extrairMetadadosRequest(req);
    const token = this.lerCookie(req, COOKIE_RENOVACAO);
    if (!token) {
      this.limparCookies(res);
      await this.eventosSeguranca.registrar({
        tipo: 'REFRESH_FALHA',
        resultado: ResultadoEventoSeguranca.FALHA,
        ...meta,
      });
      throw new UnauthorizedException('Sua sessão foi encerrada. Faça login novamente.');
    }
    try {
      const sessao = await this.authService.renovar(token, meta);
      this.definirCookies(res, sessao);
      res.status(204).send();
    } catch (erro) {
      this.limparCookies(res);
      throw erro;
    }
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res() res: Response): Promise<void> {
    const meta = EventosSegurancaService.extrairMetadadosRequest(req);
    await this.authService.encerrarSessao(this.lerCookie(req, COOKIE_RENOVACAO), meta);
    this.limparCookies(res);
    res.status(204).send();
  }

  @Post('login')
  async login(
    @Body() body: { email?: string; password?: string },
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const email = typeof body?.email === 'string' ? body.email : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!email.trim() || !password) {
      throw new UnauthorizedException('Informe email e senha.');
    }

    const meta = EventosSegurancaService.extrairMetadadosRequest(req);
    const usuario = await this.authService.loginComCredenciais(email, password, meta);
    const sessao = await this.authService.emitirSessao(usuario);
    await this.authService.registrarLoginSucesso(usuario.id, meta);
    this.definirCookies(res, sessao);
    res.status(200).json({
      authenticated: true,
      user: {
        name: usuario.nome,
        email: usuario.email,
        activeRole: usuario.perfilCodigo,
      },
    });
  }

  private lerCookie(req: Request, nome: string): string | undefined {
    const cookies = req.cookies as Record<string, string | undefined> | undefined;
    return cookies?.[nome];
  }

  private opcoesCookie(duracaoMs: number, caminho: string): CookieOptions {
    return {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: caminho,
      maxAge: duracaoMs,
    };
  }

  private definirCookies(res: Response, sessao: Sessao): void {
    res.cookie(
      COOKIE_ACESSO,
      sessao.accessToken,
      this.opcoesCookie(this.authService.duracaoAcessoMs, '/'),
    );
    res.cookie(
      COOKIE_RENOVACAO,
      sessao.refreshToken,
      this.opcoesCookie(this.authService.duracaoRenovacaoMs, CAMINHO_COOKIE_RENOVACAO),
    );
  }

  private limparCookies(res: Response): void {
    res.clearCookie(COOKIE_ACESSO, { path: '/' });
    res.clearCookie(COOKIE_RENOVACAO, { path: CAMINHO_COOKIE_RENOVACAO });
  }
}
