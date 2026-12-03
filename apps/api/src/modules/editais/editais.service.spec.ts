import { DataSource } from 'typeorm';
import { AuditoriaService } from '../auditoria/auditoria.service';
import { Edital } from './entities/edital.entity';
import { EditaisRepository } from './editais.repository';
import { EditaisService } from './editais.service';
import { TipoEdital } from './editais.types';

describe('EditaisService', () => {
  let service: EditaisService;
  let repository: jest.Mocked<Pick<EditaisRepository, 'findAll' | 'findPublished'>>;
  let dataSource: Pick<DataSource, 'transaction'>;
  let auditoria: Pick<AuditoriaService, 'registrar'>;

  beforeEach(() => {
    repository = { findAll: jest.fn(), findPublished: jest.fn() };
    dataSource = { transaction: jest.fn() } as unknown as Pick<DataSource, 'transaction'>;
    auditoria = { registrar: jest.fn() };
    service = new EditaisService(dataSource as DataSource, auditoria as AuditoriaService, repository);
  });

  it('lista editais pelo repositório', async () => {
    repository.findAll.mockResolvedValue([]);
    await expect(service.listar()).resolves.toEqual([]);
    expect(repository.findAll).toHaveBeenCalledTimes(1);
  });

  it('responde 404 quando o edital publicado não existe', async () => {
    repository.findPublished.mockResolvedValue(null);
    await expect(service.detalhe('id')).rejects.toMatchObject({ status: 404 });
  });

  it('cria o edital e registra auditoria na mesma transação', async () => {
    const data = { codigo: '186/2015', tipo: TipoEdital.INCUBACAO, titulo: 'Edital de incubação' };
    const edital = { ...data, id: 'edital-id', descricao: null } as Edital;
    const create = jest.fn().mockReturnValue(edital);
    const save = jest.fn().mockResolvedValue(edital);
    (dataSource.transaction as jest.Mock).mockImplementation((callback) => callback({ getRepository: () => ({ create, save }) }));
    (auditoria.registrar as jest.Mock).mockResolvedValue({ id: 'evento-id' });
    const contexto = { atorId: 'gestor-id', atorPerfil: 'GESTOR', origem: '/api/editais' };

    await expect(service.criar(data, contexto)).resolves.toEqual(edital);
    expect(auditoria.registrar).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
      tipo: 'EDITAL_CRIADO', recursoTipo: 'EDITAL', recursoId: edital.id,
    }));
  });
});
