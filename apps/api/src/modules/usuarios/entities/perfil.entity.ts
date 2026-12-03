import { Column, Entity, JoinTable, ManyToMany, PrimaryColumn } from 'typeorm';
import { CodigoPerfil } from '../usuarios.types';
import { Permissao } from './permissao.entity';

@Entity({ name: 'perfis' })
export class Perfil {
  @PrimaryColumn({ type: 'varchar', length: 30 })
  codigo!: CodigoPerfil;

  @Column({ length: 60 })
  nome!: string;

  @ManyToMany(() => Permissao)
  @JoinTable({
    name: 'perfis_permissoes',
    joinColumn: { name: 'perfilCodigo', referencedColumnName: 'codigo' },
    inverseJoinColumn: { name: 'permissaoCodigo', referencedColumnName: 'codigo' },
  })
  permissoes!: Permissao[];
}
