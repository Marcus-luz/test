import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback } from 'passport-google-oauth20';
import { AuthService } from './auth.service';
import { EventosSegurancaService } from '../auditoria/eventos-seguranca.service';

type GoogleProfile = {
  id: string;
  displayName: string;
  name?: { givenName?: string; familyName?: string };
  emails?: Array<{ value: string; verified?: boolean | string }>;
};

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(
    configService: ConfigService,
    private readonly authService: AuthService,
    private readonly eventosSeguranca: EventosSegurancaService,
  ) {
    super({
      clientID: configService.get<string>('GOOGLE_CLIENT_ID', 'ID_TEMPORARIO'),
      clientSecret: configService.get<string>('GOOGLE_CLIENT_SECRET', 'SECRET_TEMPORARIO'),
      callbackURL: configService.get<string>(
        'GOOGLE_CALLBACK_URL',
        'http://localhost:3001/api/auth/google/callback',
      ),
      scope: ['email', 'profile'],
    });
  }

  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: GoogleProfile,
    done: VerifyCallback,
  ): Promise<void> {
    const infoEmail = profile.emails?.[0];
    const email = infoEmail?.value;
    if (!email || !profile.id) {
      await this.authService.registrarFalhaLogin('Identidade ou e-mail ausente no Google');
      done(new UnauthorizedException('O Google não retornou a identidade necessária.'));
      return;
    }

    if (String(infoEmail.verified) !== 'true') {
      await this.authService.registrarFalhaLogin('E-mail Google não verificado');
      done(new UnauthorizedException('O e-mail da conta Google não está verificado.'));
      return;
    }

    const nome =
      profile.displayName ||
      [profile.name?.givenName, profile.name?.familyName].filter(Boolean).join(' ');
    if (!nome) {
      await this.authService.registrarFalhaLogin('Nome ausente no perfil Google');
      done(new UnauthorizedException('O Google não retornou o nome da conta.'));
      return;
    }

    try {
      const usuario = await this.authService.validarOuCriarUsuario({
        googleSub: profile.id,
        email: email.toLowerCase(),
        nome,
      });
      done(null, usuario);
    } catch (error: unknown) {
      await this.authService.registrarFalhaLogin('Validação de usuário negada', {
        bloqueado: true,
      });
      done(error instanceof Error ? error : new UnauthorizedException());
    }
  }
}