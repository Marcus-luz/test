import {
  IsArray,
  IsEmail,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  MaxLength,
  Min,
  Max,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AreaTecnologica } from '../propostas.types';
import { PapelProponente } from '../propostas.types';

export class OrganizacaoDto {
  @ApiProperty()
  @IsString() @MinLength(1) @MaxLength(200) nome!: string;
  @IsOptional() @IsString() @MaxLength(200) nomeFantasia?: string | null;
  @IsOptional() @IsString() @MaxLength(24) cnpj?: string | null;
  @IsOptional() @IsString() @MaxLength(150) areaAtuacao?: string | null;
  @IsOptional() @IsString() @MaxLength(100) municipio?: string | null;
  @IsOptional() @IsString() @Length(2, 2) uf?: string | null;
  @IsOptional() @IsString() @MaxLength(255) site?: string | null;
}

export class ProponenteDto {
  @ApiProperty({ enum: PapelProponente })
  @IsEnum(PapelProponente) papel!: PapelProponente;
  @ApiProperty()
  @IsString() @MinLength(1) @MaxLength(150) nome!: string;
  @ApiProperty()
  @IsString() @MaxLength(20) cpf!: string;
  @IsOptional() @IsEmail() @MaxLength(254) email?: string | null;
  @IsOptional() @IsString() @MaxLength(20) telefone?: string | null;
  @IsOptional() @IsString() @MaxLength(100) funcao?: string | null;
  @IsOptional() @IsUUID() usuarioId?: string | null;
}

export class AtualizarRascunhoDto {
  @ApiProperty()
  @IsInt()
  @Min(1)
  versao!: number;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  titulo?: string;

  @IsOptional()
  @IsString()
  resumo?: string | null;

  @IsOptional()
  @IsEnum(AreaTecnologica)
  areaTecnologica?: AreaTecnologica | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000000)
  potencialEmpregos?: number | null;

  @IsOptional()
  @Matches(/^\d{1,12}(\.\d{1,2})?$/, {
    message: 'Informe uma renda não negativa com até duas casas decimais.',
  })
  rendaPotencialMensal?: string | null;

  @IsOptional()
  @Matches(/^\d{1,12}(\.\d{1,2})?$/, {
    message: 'Informe um investimento não negativo com até duas casas decimais.',
  })
  investimentoPrevisto?: string | null;

  @IsOptional()
  @IsObject()
  @ApiPropertyOptional({ type: OrganizacaoDto })
  @ValidateNested()
  @Type(() => OrganizacaoDto)
  organizacao?: OrganizacaoDto | null;

  @IsOptional()
  @IsArray()
  @IsObject({ each: true })
  @ApiPropertyOptional({ type: [ProponenteDto] })
  @ValidateNested({ each: true })
  @Type(() => ProponenteDto)
  proponentes?: ProponenteDto[];
}
