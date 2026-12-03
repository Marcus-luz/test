import { Controller, Get, Param, ParseUUIDPipe, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { RequireRoles } from '../../common/decorators/require-roles.decorator';
import type { CodigoPerfil } from '../usuarios/usuarios.types';
import { HistoricoAuditoriaService } from './historico.service';
type RequestComUsuario = Request & { user: { id: string; activeRole: CodigoPerfil } };

@ApiTags('auditoria')
@Controller('propostas')
export class HistoricoAuditoriaController {
  constructor(private readonly historico: HistoricoAuditoriaService) {}
  @Get(':id/historico')
  @RequireRoles('GESTOR', 'AUDITOR', 'PROPONENTE')
  @ApiOperation({ summary: 'Consulta o histórico de eventos de uma proposta' })
  listar(@Param('id', ParseUUIDPipe) id: string, @Req() req: RequestComUsuario) { return this.historico.listar(id, req.user.id, req.user.activeRole); }
}
