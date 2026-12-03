import {
  BadRequestException,
  Body,
  Controller,
  Param,
  Patch,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { EventosSegurancaService } from '../auditoria/eventos-seguranca.service';
import { UsuariosService } from './usuarios.service';
import {
  CODIGOS_PERFIL,
  CODIGOS_PERMISSAO,
  type CodigoPerfil,
  type CodigoPermissao,
} from './usuarios.types';

type AuthenticatedRequest = Request & {
  user?: { sub?: string; id?: string; activeRole?: CodigoPerfil };
};

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMINISTRADOR')
export class UsuariosController {
  constructor(
    private readonly usuariosService: UsuariosService,
    private readonly eventosSeguranca: EventosSegurancaService,
  ) {}

  @Patch('usuarios/:id/perfil')
  async alterarPerfil(
    @Param('id') id: string,
    @Body('perfilCodigo') perfilCodigo: unknown,
    @Req() req: AuthenticatedRequest,
  ) {
    if (typeof perfilCodigo !== 'string' || !CODIGOS_PERFIL.includes(perfilCodigo as CodigoPerfil)) {
      throw new BadRequestException(
        `perfilCodigo inválido. Use um dos valores: ${CODIGOS_PERFIL.join(', ')}.`,
      );
    }

    const atorId = req.user?.sub ?? req.user?.id ?? null;
    const meta = EventosSegurancaService.extrairMetadadosRequest(req);

    const usuario = await this.usuariosService.alterarPerfilUsuario(
      id,
      perfilCodigo as CodigoPerfil,
      atorId,
      meta,
    );

    return {
      id: usuario.id,
      email: usuario.email,
      nome: usuario.nome,
      perfilCodigo: usuario.perfilCodigo,
      ativo: usuario.ativo,
    };
  }

  @Put('perfis/:codigo/permissoes')
  async atualizarPermissoes(
    @Param('codigo') codigo: string,
    @Body('permissoes') permissoes: unknown,
    @Req() req: AuthenticatedRequest,
  ) {
    if (!CODIGOS_PERFIL.includes(codigo as CodigoPerfil)) {
      throw new BadRequestException(
        `Código de perfil inválido. Use um dos valores: ${CODIGOS_PERFIL.join(', ')}.`,
      );
    }

    if (!Array.isArray(permissoes) || permissoes.some((p) => typeof p !== 'string')) {
      throw new BadRequestException('O campo "permissoes" deve ser uma lista de códigos de permissão.');
    }

    const invalidas = permissoes.filter((p) => !CODIGOS_PERMISSAO.includes(p as CodigoPermissao));
    if (invalidas.length > 0) {
      throw new BadRequestException(
        `Permissões inválidas: ${invalidas.join(', ')}. Valores aceitos: ${CODIGOS_PERMISSAO.join(', ')}.`,
      );
    }

    const atorId = req.user?.sub ?? req.user?.id ?? null;
    const meta = EventosSegurancaService.extrairMetadadosRequest(req);

    const perfil = await this.usuariosService.atualizarPermissoesPerfil(
      codigo as CodigoPerfil,
      permissoes as CodigoPermissao[],
      atorId,
      meta,
    );

    return {
      codigo: perfil.codigo,
      nome: perfil.nome,
      permissoes: perfil.permissoes.map((permissao) => permissao.codigo),
    };
  }
}