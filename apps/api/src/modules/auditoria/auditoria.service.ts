import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { EventoAuditoria } from './entities/evento-auditoria.entity';

export type DadosAuditoria = {
  atorId: string | null; atorPerfil: string | null; tipo: string; recursoTipo: string; recursoId: string | null;
  propostaId?: string | null; enderecoIp?: string | null; agenteUsuario?: string | null; origem?: string | null;
};

export const TiposEventoAuditoria = {
  EDITAL_CRIADO: 'EDITAL_CRIADO', EDITAL_ALTERADO: 'EDITAL_ALTERADO', EDITAL_PUBLICADO: 'EDITAL_PUBLICADO',
  PROPOSTA_CRIADA: 'PROPOSTA_CRIADA', PROPOSTA_SUBMETIDA: 'PROPOSTA_SUBMETIDA', DOCUMENTO_ENVIADO: 'DOCUMENTO_ENVIADO',
  TRIAGEM_DECIDIDA: 'TRIAGEM_DECIDIDA', AJUSTE_SOLICITADO: 'AJUSTE_SOLICITADO', AJUSTE_REENVIADO: 'AJUSTE_REENVIADO',
  AVALIADOR_DESIGNADO: 'AVALIADOR_DESIGNADO', AVALIACAO_CONCLUIDA: 'AVALIACAO_CONCLUIDA', RESULTADO_PUBLICADO: 'RESULTADO_PUBLICADO', RESULTADO_HOMOLOGADO: 'RESULTADO_HOMOLOGADO',
} as const;

@Injectable()
export class AuditoriaService {
  registrar(manager: EntityManager, dados: DadosAuditoria): Promise<EventoAuditoria> {
    const repository = manager.getRepository(EventoAuditoria);
    return repository.save(repository.create({
      ...dados,
      propostaId: dados.propostaId ?? null,
      enderecoIp: dados.enderecoIp ?? null,
      agenteUsuario: dados.agenteUsuario?.slice(0, 512) ?? null,
      origem: dados.origem?.slice(0, 255) ?? null,
    }));
  }
}
