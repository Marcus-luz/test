import { IsEmail, IsOptional, IsString, MaxLength, MinLength, Matches } from 'class-validator';
import { Transform } from 'class-transformer';

export class RegistroDto {
  @IsString()
  @Matches(/\S/, { message: 'Informe seu nome.' })
  @MaxLength(150)
  nome!: string;

  @IsEmail()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @MaxLength(254)
  email!: string;

  @IsOptional()
  @IsString()
  @MinLength(8, { message: 'Use uma senha com pelo menos 8 caracteres.' })
  @MaxLength(128)
  password?: string;
}
