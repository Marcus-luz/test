import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class CriarRascunhoDto {
  @IsUUID()
  editalId!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(200)
  titulo!: string;
}
