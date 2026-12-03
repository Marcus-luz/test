import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { Request } from 'express';
import { Repository } from 'typeorm';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { COOKIE_ACESSO } from './auth.constants';

type JwtPayload = {
  sub: string;
  email: string;
  activeRole: string;
  nome: string;
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    @InjectRepository(Usuario)
    private readonly usuarios: Repository<Usuario>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: Request) => {
          const cookies = request?.cookies as Record<string, string | undefined> | undefined;
          return cookies?.[COOKIE_ACESSO] ?? null;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload) {
    if (!payload?.sub) {
      throw new UnauthorizedException('Credencial inválida.');
    }

    const usuario = await this.usuarios.findOne({ where: { id: payload.sub } });
    if (!usuario?.ativo) {
      throw new UnauthorizedException('Esta conta está desativada.');
    }

    return {
      id: usuario.id,
      email: usuario.email,
      activeRole: usuario.perfilCodigo,
      nome: usuario.nome,
    };
  }
}