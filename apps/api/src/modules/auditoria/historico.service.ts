import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Proposta } from '../propostas/entities/proposta.entity';
import type { CodigoPerfil } from '../usuarios/usuarios.types';
import { EventoAuditoria } from './entities/evento-auditoria.entity';

@Injectable()
export class HistoricoAuditoriaService {
  constructor(private readonly dataSource: DataSource) {}
  async listar(propostaId: string, usuarioId: string, perfil: CodigoPerfil) {
    const propostaRepo = this.dataSource.getRepository(Proposta);
    const proposta = await propostaRepo.findOne({ where: perfil === 'PROPONENTE' ? { id: propostaId, autorId: usuarioId } : { id: propostaId }, select: { id: true } });
    if (!proposta) {
      if (perfil === 'PROPONENTE' && await propostaRepo.exist({ where: { id: propostaId } })) throw new ForbiddenException('Você não tem acesso a esta proposta.');
      throw new NotFoundException('Proposta não encontrada.');
    }
    const eventos = await this.dataSource.getRepository(EventoAuditoria).find({ where: { propostaId }, relations: { ator: true }, order: { ocorridoEm: 'ASC' } });
    if (perfil === 'PROPONENTE') return eventos.map(({ tipo, ocorridoEm }) => ({ tipo, ocorridoEm }));
    return eventos.map((evento) => ({ tipo: evento.tipo, ator: evento.ator ? { id: evento.ator.id, nome: evento.ator.nome } : null, perfil: evento.atorPerfil, ocorridoEm: evento.ocorridoEm }));
  }
}
