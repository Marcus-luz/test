import { Column, Entity, PrimaryColumn } from 'typeorm';
import { CodigoPermissao } from '../usuarios.types';

@Entity({ name: 'permissoes' })
export class Permissao {
  @PrimaryColumn({ type: 'varchar', length: 60 })
  codigo!: CodigoPermissao;

  @Column({ length: 200 })
  descricao!: string;
}
