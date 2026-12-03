import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put, Query, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequireRoles } from '../../common/decorators/require-roles.decorator';
import { ChecklistTriagemDto, DecisaoTriagemDto, DocumentoFisicoDto, DocumentoTriagemDto, PaginacaoTriagemDto } from './dto/triagem.dto';
import { TriagemService } from './triagem.service';
import { contextoAuditoria, RequestAuditoria } from '../auditoria/auditoria-request';
type RequestAutenticada = RequestAuditoria & { user: { id: string } };

@ApiTags('triagem')
@Controller('triagem')
export class TriagemController {
  constructor(private readonly service: TriagemService) {}
  @Get('fila') @RequireRoles('GESTOR') @ApiOperation({ summary: 'Lista propostas submetidas para triagem' })
  fila(@Query() query: PaginacaoTriagemDto) { return this.service.fila(query); }
  @Get('propostas/:id') @RequireRoles('GESTOR') @ApiOperation({ summary: 'Consulta dados e histórico para triagem' })
  detalhes(@Param('id', ParseUUIDPipe) id: string) { return this.service.detalhes(id); }
  @Put('propostas/:id/documentos/:did') @RequireRoles('GESTOR') @ApiOperation({ summary: 'Confere documento da proposta' })
  documento(@Param('id', ParseUUIDPipe) id: string, @Param('did', ParseUUIDPipe) did: string, @Req() req: RequestAutenticada, @Body() dto: DocumentoTriagemDto) { return this.service.atualizarDocumento(id, did, req.user.id, dto, contextoAuditoria(req)); }
  @Post('propostas/:id/documentos-fisicos') @RequireRoles('GESTOR') @ApiOperation({ summary: 'Registra documento recebido fisicamente' })
  documentoFisico(@Param('id', ParseUUIDPipe) id: string, @Req() req: RequestAutenticada, @Body() dto: DocumentoFisicoDto) { return this.service.registrarDocumentoFisico(id, req.user.id, dto, contextoAuditoria(req)); }
  @Put('propostas/:id/checklist') @RequireRoles('GESTOR') @ApiOperation({ summary: 'Registra checklist tecnológico e ambiental' })
  checklist(@Param('id', ParseUUIDPipe) id: string, @Req() req: RequestAutenticada, @Body() dto: ChecklistTriagemDto) { return this.service.checklist(id, req.user.id, dto, contextoAuditoria(req)); }
  @Post('propostas/:id/decisao') @RequireRoles('GESTOR') @ApiOperation({ summary: 'Aprova, reprova ou solicita ajuste' })
  decidir(@Param('id', ParseUUIDPipe) id: string, @Req() req: RequestAutenticada, @Body() dto: DecisaoTriagemDto) { return this.service.decidir(id, req.user.id, dto, contextoAuditoria(req)); }
}

@ApiTags('propostas')
@Controller('propostas')
export class AcompanhamentoController {
  constructor(private readonly service: TriagemService) {}
  @Get(':id/acompanhamento') @RequireRoles('PROPONENTE') @ApiOperation({ summary: 'Consulta status, pendências, feedback e linha do tempo' })
  acompanhamento(@Param('id', ParseUUIDPipe) id: string, @Req() req: RequestAutenticada) { return this.service.acompanhamento(id, req.user.id); }
  @Post(':id/ajustes/reenvio') @RequireRoles('PROPONENTE') @ApiOperation({ summary: 'Reenvia proposta após corrigir os ajustes' })
  reenviar(@Param('id', ParseUUIDPipe) id: string, @Req() req: RequestAutenticada) { return this.service.reenviar(id, req.user.id, contextoAuditoria(req)); }
}

@ApiTags('notificações')
@Controller('notificacoes')
export class NotificacoesController {
  constructor(private readonly service: TriagemService) {}
  @Get('minhas') @RequireRoles('PROPONENTE', 'GESTOR', 'AVALIADOR', 'AUDITOR', 'ADMINISTRADOR') @ApiOperation({ summary: 'Lista notificações do usuário autenticado' })
  minhas(@Req() req: RequestAutenticada) { return this.service.notificacoes(req.user.id); }
}
