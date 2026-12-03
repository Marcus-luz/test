import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Usuario } from './entities/usuario.entity';
import { Perfil } from './entities/perfil.entity';
import { Permissao } from './entities/permissao.entity';
import { CodigoPerfil, CodigoPermissao } from './usuarios.types';
import {
  EventosSegurancaService,
  type RegistrarEventoSegurancaInput,
} from '../auditoria/eventos-seguranca.service';
import { ResultadoEventoSeguranca } from '../auditoria/entities/evento-seguranca.entity';

type ContextoEvento = Omit<RegistrarEventoSegurancaInput, 'tipo' | 'resultado' | 'usuarioId'>;

@Injectable()
export class UsuariosService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarios: Repository<Usuario>,
    @InjectRepository(Perfil)
    private readonly perfis: Repository<Perfil>,
    @InjectRepository(Permissao)
    private readonly permissoes: Repository<Permissao>,
    private readonly eventosSeguranca: EventosSegurancaService,
  ) {}

  async alterarPerfilUsuario(
    alvoUsuarioId: string,
    novoPerfilCodigo: CodigoPerfil,
    atorUsuarioId?: string | null,
    meta?: ContextoEvento,
  ): Promise<Usuario> {
    const usuario = await this.usuarios.findOne({ where: { id: alvoUsuarioId } });
    if (!usuario) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    const perfilExiste = await this.perfis.findOne({ where: { codigo: novoPerfilCodigo } });
    if (!perfilExiste) {
      throw new NotFoundException('Perfil não encontrado.');
    }

    usuario.perfilCodigo = novoPerfilCodigo;
    const salvo = await this.usuarios.save(usuario);

    await this.eventosSeguranca.registrar({
      tipo: 'ALTERACAO_PERFIL_USUARIO',
      resultado: ResultadoEventoSeguranca.SUCESSO,
      usuarioId: atorUsuarioId ?? alvoUsuarioId,
      ...meta,
    });

    return salvo;
  }

  async atualizarPermissoesPerfil(
    perfilCodigo: CodigoPerfil,
    codigosPermissao: CodigoPermissao[],
    atorUsuarioId?: string | null,
    meta?: ContextoEvento,
  ): Promise<Perfil> {
    const perfil = await this.perfis.findOne({
      where: { codigo: perfilCodigo },
      relations: { permissoes: true },
    });
    if (!perfil) {
      throw new NotFoundException('Perfil não encontrado.');
    }

    const entidadesPermissao =
      codigosPermissao.length > 0
        ? await this.permissoes.find({ where: { codigo: In(codigosPermissao) } })
        : [];

    perfil.permissoes = entidadesPermissao;
    const salvo = await this.perfis.save(perfil);

    await this.eventosSeguranca.registrar({
      tipo: 'ALTERACAO_PERMISSAO',
      resultado: ResultadoEventoSeguranca.SUCESSO,
      usuarioId: atorUsuarioId ?? null,
      ...meta,
    });

    return salvo;
  }
}