import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AuditoriaService } from '../auditoria/auditoria.service';
import { ContextoAuditoria } from '../auditoria/auditoria-request';
import { Edital } from './entities/edital.entity';
import { EditaisRepository } from './editais.repository';
import { CreateEditalInput } from './editais.types';

@Injectable()
export class EditaisService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly auditoria: AuditoriaService,
    @Inject(EditaisRepository)
    private readonly editaisRepository: Pick<EditaisRepository, 'findAll' | 'findPublished'>,
  ) {}

  listar() {
    return this.editaisRepository.findAll();
  }

  async detalhe(id: string) {
    const edital = await this.editaisRepository.findPublished(id);
    if (!edital) throw new NotFoundException('Edital publicado não encontrado.');
    return edital;
  }

  criar(data: CreateEditalInput, contexto: ContextoAuditoria) {
    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(Edital);
      const edital = await repo.save(repo.create({ ...data, descricao: data.descricao ?? null }));
      await this.auditoria.registrar(manager, {
        ...contexto,
        tipo: 'EDITAL_CRIADO',
        recursoTipo: 'EDITAL',
        recursoId: edital.id,
      });
      return edital;
    });
  }
}
