import { ApiProperty, ApiPropertyOptional, IntersectionType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { OrganizacaoDto, ProponenteDto } from './atualizar-rascunho.dto';
import { VersaoRascunhoDto } from './plano.dto';
import { TipoDocumento } from '../propostas.types';

export class SalvarOrganizacaoDto extends VersaoRascunhoDto {
  @ApiProperty({ type: OrganizacaoDto })
  @IsObject()
  @ValidateNested()
  @Type(() => OrganizacaoDto)
  organizacao!: OrganizacaoDto;
}

export class CriarPessoaDto extends IntersectionType(VersaoRascunhoDto, ProponenteDto) {}
export class EditarPessoaDto extends IntersectionType(
  VersaoRascunhoDto,
  PartialType(ProponenteDto, { skipNullProperties: false }),
) {}

export class AnexarDocumentoDto extends VersaoRascunhoDto {
  @ApiProperty({ enum: TipoDocumento })
  @IsEnum(TipoDocumento)
  tipo!: TipoDocumento;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  descricao!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  substituirId?: string;
}

export class AnexarDocumentoSwaggerDto extends AnexarDocumentoDto {
  @ApiProperty({ type: 'string', format: 'binary' })
  arquivo!: never;
}
