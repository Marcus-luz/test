import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { ImpactoAmbiental } from '../entities/triagem.entity';
import { SituacaoDocumento } from '../../propostas/propostas.types';

export class PaginacaoTriagemDto {
  @ApiPropertyOptional() @Type(() => Number) @IsInt() @Min(1) @IsOptional() page = 1;
  @ApiPropertyOptional() @Type(() => Number) @IsInt() @Min(1) @IsOptional() limit = 20;
  @ApiPropertyOptional() @IsString() @IsOptional() editalId?: string;
}
export class DocumentoTriagemDto {
  @ApiProperty({ enum: SituacaoDocumento }) @IsEnum(SituacaoDocumento) situacao!: SituacaoDocumento;
  @ApiPropertyOptional() @IsString() @MaxLength(5000) @IsOptional() observacao?: string;
}
export class DocumentoFisicoDto {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(200) descricao!: string;
  @ApiPropertyOptional() @IsString() @IsOptional() @MaxLength(5000) observacao?: string;
}
export class ChecklistTriagemDto {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(30) baseTecnologica!: string;
  @ApiProperty({ enum: ImpactoAmbiental }) @IsEnum(ImpactoAmbiental) impactoAmbiental!: ImpactoAmbiental;
}
export class DecisaoTriagemDto {
  @ApiProperty({ enum: ['APROVAR', 'REPROVAR', 'AJUSTE'] }) @IsEnum(['APROVAR', 'REPROVAR', 'AJUSTE']) decisao!: 'APROVAR' | 'REPROVAR' | 'AJUSTE';
  @ApiPropertyOptional() @IsString() @MaxLength(10000) @IsOptional() justificativa?: string;
  @ApiPropertyOptional() @IsDateString() @IsOptional() prazo?: string;
}
