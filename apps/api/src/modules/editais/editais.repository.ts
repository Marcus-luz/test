import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Edital } from './entities/edital.entity';
import { CreateEditalInput, SituacaoEdital } from './editais.types';

@Injectable()
export class EditaisRepository {
  constructor(
    @InjectRepository(Edital)
    private readonly repository: Repository<Edital>,
  ) {}

  findAll(): Promise<Edital[]> {
    return this.repository.find({
      where: { situacao: SituacaoEdital.PUBLICADO },
      order: { criadoEm: 'DESC' },
    });
  }

  findPublished(id: string) {
    return this.repository.findOne({
      where: { id, situacao: SituacaoEdital.PUBLICADO },
      relations: { etapas: true, criterios: true },
    });
  }

  create(data: CreateEditalInput): Promise<Edital> {
    const edital = this.repository.create({
      ...data,
      descricao: data.descricao ?? null,
    });
    return this.repository.save(edital);
  }
}
