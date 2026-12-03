import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AnexarDocumentoDto,
  AnexarDocumentoSwaggerDto,
  CriarPessoaDto,
  EditarPessoaDto,
  SalvarOrganizacaoDto,
} from './dto/operacoes-proposta.dto';
import { SalvarPlanoDto, VersaoRascunhoDto } from './dto/plano.dto';
import { limiteUpload } from './arquivos-propostas';
import type { ArquivoEnviado } from './arquivos-propostas';
import { RequireRoles } from '../../common/decorators/require-roles.decorator';
import { PropostasService } from './propostas.service';
import { CriarRascunhoDto } from './dto/criar-rascunho.dto';
import { AtualizarRascunhoDto } from './dto/atualizar-rascunho.dto';
import { contextoAuditoria, RequestAuditoria } from '../auditoria/auditoria-request';

type RequestAutenticada = RequestAuditoria & { user: { id: string; activeRole: import('../usuarios/usuarios.types').CodigoPerfil } };

@ApiTags('propostas')
@Controller('propostas')
export class PropostasController {
  constructor(private readonly propostasService: PropostasService) {}

  @Put(':id/organizacao')
  @RequireRoles('PROPONENTE')
  @ApiOperation({ summary: 'Salvar organização' })
  organizacao(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestAutenticada,
    @Body() dto: SalvarOrganizacaoDto,
  ) {
    return this.propostasService.organizacao(id, req.user.id, dto.versao, dto.organizacao, contextoAuditoria(req));
  }

  @Post(':id/proponentes')
  @RequireRoles('PROPONENTE')
  @ApiOperation({ summary: 'Cadastrar proponente' })
  criarPessoa(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestAutenticada,
    @Body() dto: CriarPessoaDto,
  ) {
    const { versao, ...pessoa } = dto;
    return this.propostasService.pessoa(id, req.user.id, versao, pessoa, contextoAuditoria(req));
  }

  @Patch(':id/proponentes/:pid')
  @RequireRoles('PROPONENTE')
  @ApiOperation({ summary: 'Editar proponente' })
  editarPessoa(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestAutenticada,
    @Param('pid', ParseUUIDPipe) pid: string,
    @Body() dto: EditarPessoaDto,
  ) {
    const { versao, ...pessoa } = dto;
    return this.propostasService.pessoa(id, req.user.id, versao, pessoa, contextoAuditoria(req), pid);
  }

  @Delete(':id/proponentes/:pid')
  @RequireRoles('PROPONENTE')
  @ApiOperation({ summary: 'Remover integrante' })
  removerPessoa(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestAutenticada,
    @Param('pid', ParseUUIDPipe) pid: string,
    @Query() dto: VersaoRascunhoDto,
  ) {
    return this.propostasService.removerPessoa(id, req.user.id, dto.versao, pid, contextoAuditoria(req));
  }

  @Put(':id/plano')
  @RequireRoles('PROPONENTE')
  @ApiOperation({ summary: 'Salvar Plano de Negócios' })
  salvarPlano(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestAutenticada,
    @Body() dto: SalvarPlanoDto,
  ) {
    return this.propostasService.salvarPlano(id, req.user.id, dto, contextoAuditoria(req));
  }

  @Delete(':id/documentos/:did')
  @RequireRoles('PROPONENTE')
  @ApiOperation({ summary: 'Remover documento' })
  removerDocumento(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestAutenticada,
    @Param('did', ParseUUIDPipe) did: string,
    @Query() dto: VersaoRascunhoDto,
  ) {
    return this.propostasService.removerDocumento(id, req.user.id, dto.versao, did, contextoAuditoria(req));
  }

  @Post(':id/documentos')
  @RequireRoles('PROPONENTE')
  @ApiOperation({ summary: 'Anexar ou substituir PDF do rascunho' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: AnexarDocumentoSwaggerDto })
  @UseInterceptors(
    FileInterceptor('arquivo', {
      limits: { fileSize: limiteUpload(), files: 1, fields: 4 },
    }),
  )
  anexar(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: RequestAutenticada,
    @Body() dto: AnexarDocumentoDto,
    @UploadedFile() arquivo: ArquivoEnviado,
  ) {
    return this.propostasService.anexar(
      id,
      req.user.id,
      dto.versao,
      dto.tipo,
      dto.descricao,
      arquivo,
      contextoAuditoria(req),
      dto.substituirId,
    );
  }

  @Get(':id/documentos/:did/arquivo')
  @RequireRoles('PROPONENTE')
  @ApiOperation({ summary: 'Baixar PDF de uma proposta própria' })
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async baixar(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('did', ParseUUIDPipe) did: string,
    @Req() req: RequestAutenticada,
  ) {
    const { nome, buffer } = await this.propostasService.baixar(id, req.user.id, did);
    return new StreamableFile(buffer, {
      type: 'application/pdf',
      disposition: `attachment; filename="documento.pdf"; filename*=UTF-8''${encodeURIComponent(nome).replace(/['()*]/g, (c) => '%' + c.charCodeAt(0).toString(16))}`,
    });
  }

  @Post(':id/submissao')
  @RequireRoles('PROPONENTE')
  @ApiOperation({ summary: 'Submete um rascunho próprio e emite protocolo' })
  submeter(@Param('id', new ParseUUIDPipe()) id: string, @Req() req: RequestAutenticada) {
    return this.propostasService.submeter(id, req.user.id, contextoAuditoria(req));
  }

  @Post()
  @RequireRoles('PROPONENTE')
  @ApiOperation({ summary: 'Cria um rascunho de proposta em edital publicado' })
  criar(@Body() dto: CriarRascunhoDto, @Req() req: RequestAutenticada) {
    return this.propostasService.criarRascunho(req.user.id, dto, contextoAuditoria(req));
  }

  @Get('minhas')
  @RequireRoles('PROPONENTE')
  @ApiOperation({ summary: 'Lista os rascunhos e propostas do Proponente autenticado' })
  listarMinhas(@Req() req: RequestAutenticada) {
    return this.propostasService.listarMinhas(req.user.id);
  }

  @Get(':id')
  @RequireRoles('PROPONENTE')
  @ApiOperation({ summary: 'Consulta uma proposta própria' })
  obter(@Param('id', new ParseUUIDPipe()) id: string, @Req() req: RequestAutenticada) {
    return this.propostasService.obter(id, req.user.id);
  }

  @Patch(':id')
  @RequireRoles('PROPONENTE')
  @ApiOperation({ summary: 'Salva parcialmente um rascunho próprio com controle de versão' })
  atualizar(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: AtualizarRascunhoDto,
    @Req() req: RequestAutenticada,
  ) {
    return this.propostasService.atualizarRascunho(id, req.user.id, dto, contextoAuditoria(req));
  }
}
