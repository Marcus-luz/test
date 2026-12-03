import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { TipoEdital } from '../editais.types';

export class CreateEditalDto {
  @ApiProperty({ example: '186/2015' })
  @IsString()
  @Matches(/^\d{1,4}\/\d{4}$/, { message: 'codigo deve seguir o formato número/ano, ex.: 186/2015' })
  codigo!: string;

  @ApiProperty({ enum: TipoEdital, example: TipoEdital.INCUBACAO })
  @IsEnum(TipoEdital)
  tipo!: TipoEdital;

  @ApiProperty({ example: 'Edital de incubação 2026' })
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  titulo!: string;

  @ApiPropertyOptional({ example: 'Seleção de propostas para incubação.' })
  @IsOptional()
  @IsString()
  descricao?: string;

  @ApiPropertyOptional({ default: 10, description: 'Dias corridos para o pitch (RN05)' })
  @IsOptional()
  @IsInt()
  @Min(1)
  prazoAgendamentoPitchDias?: number;

  @ApiPropertyOptional({ default: 5, description: 'Dias úteis para o resultado final (RN07)' })
  @IsOptional()
  @IsInt()
  @Min(1)
  prazoDivulgacaoResultadoDiasUteis?: number;

  @ApiPropertyOptional({ default: 3, description: 'Dias úteis para recurso (RN08)' })
  @IsOptional()
  @IsInt()
  @Min(1)
  prazoRecursoDiasUteis?: number;

  @ApiPropertyOptional({ default: 6, description: 'Validade do plano aprovado em meses (RN09)' })
  @IsOptional()
  @IsInt()
  @Min(1)
  validadePlanoMeses?: number;

  @ApiPropertyOptional({ default: 60, description: 'Dias corridos para formalizar o CNPJ (RN03)' })
  @IsOptional()
  @IsInt()
  @Min(1)
  prazoFormalizacaoCnpjDias?: number;

  @ApiPropertyOptional({ default: 50, description: 'Nota de corte do total, em % (RN06)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  notaCorteTotalPercentual?: number;

  @ApiPropertyOptional({ default: 50, description: 'Nota de corte por critério, em % (RN06)' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  notaCorteCriterioPercentual?: number;
}
