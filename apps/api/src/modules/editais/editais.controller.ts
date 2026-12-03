import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { EditaisService } from './editais.service';
import { CreateEditalDto } from './dto/create-edital.dto';
import { RequireRoles } from '../../common/decorators/require-roles.decorator';
import { contextoAuditoria, RequestAuditoria } from '../auditoria/auditoria-request';

@ApiTags('editais')
@Controller('editais')
export class EditaisController {
  constructor(private readonly editaisService: EditaisService) {}

  @Get()
  @ApiOperation({ summary: 'Lista os editais cadastrados' })
  listar() {
    return this.editaisService.listar();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consulta detalhes de um edital publicado' })
  detalhe(@Param('id', ParseUUIDPipe) id: string) {
    return this.editaisService.detalhe(id);
  }

  @Post()
  @RequireRoles('GESTOR')
  @ApiOperation({ summary: 'Cria um novo edital (Apenas Gestor)' })
  criar(@Body() dados: CreateEditalDto, @Req() req: RequestAuditoria) {
    return this.editaisService.criar(dados, contextoAuditoria(req));
  }
}
