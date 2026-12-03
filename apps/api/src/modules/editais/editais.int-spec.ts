import { DataSource, QueryFailedError, Repository } from 'typeorm';
import { CriarEditaisEtapasCriterios1794182400000 } from '../../database/migrations/1794182400000-CriarEditaisEtapasCriterios';
import { Criterio } from './entities/criterio.entity';
import { Edital } from './entities/edital.entity';
import { Etapa } from './entities/etapa.entity';
import { FaseEtapa, SituacaoEdital, TipoEdital } from './editais.types';

// Requer um PostgreSQL descartável: o schema é apagado a cada execução.
const databaseUrl = process.env.TEST_DATABASE_URL;

describe('Editais, etapas e critérios (PostgreSQL)', () => {
  let dataSource: DataSource;
  let editais: Repository<Edital>;
  let etapas: Repository<Etapa>;
  let criterios: Repository<Criterio>;

  const novoEdital = (codigo: string, extra: Partial<Edital> = {}) =>
    editais.save(
      editais.create({ codigo, tipo: TipoEdital.INCUBACAO, titulo: `Edital ${codigo}`, ...extra }),
    );

  beforeAll(async () => {
    if (!databaseUrl) {
      throw new Error('Defina TEST_DATABASE_URL para executar os testes de integração.');
    }
    dataSource = await new DataSource({
      type: 'postgres',
      url: databaseUrl,
      entities: [Edital, Etapa, Criterio],
      migrations: [CriarEditaisEtapasCriterios1794182400000],
      dropSchema: true,
    }).initialize();
    await dataSource.runMigrations();
    editais = dataSource.getRepository(Edital);
    etapas = dataSource.getRepository(Etapa);
    criterios = dataSource.getRepository(Criterio);
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('a migration produz exatamente o schema das entidades', async () => {
    const pendencias = await dataSource.driver.createSchemaBuilder().log();

    expect(pendencias.upQueries.map((q) => q.query)).toEqual([]);
  });

  it('cria o edital em rascunho com os prazos e notas de corte das regras de negócio', async () => {
    const edital = await novoEdital('186/2015');

    await expect(editais.findOneByOrFail({ id: edital.id })).resolves.toMatchObject({
      situacao: SituacaoEdital.RASCUNHO,
      prazoAgendamentoPitchDias: 10,
      prazoDivulgacaoResultadoDiasUteis: 5,
      prazoRecursoDiasUteis: 3,
      validadePlanoMeses: 6,
      prazoFormalizacaoCnpjDias: 60,
      notaCorteTotalPercentual: 50,
      notaCorteCriterioPercentual: 50,
    });
  });

  it('associa etapas e critérios ao edital', async () => {
    const edital = await novoEdital('271/2019', { tipo: TipoEdital.ASSOCIADA });
    await etapas.save([
      { editalId: edital.id, ordem: 1, nome: 'Submissão e mentoria', fase: FaseEtapa.SUBMISSAO },
      { editalId: edital.id, ordem: 2, nome: 'Vínculo P&D', fase: FaseEtapa.VINCULO_PED },
    ]);
    await criterios.save([
      { editalId: edital.id, codigo: 'inovacao', nome: 'Potencial de inovação', notaMaxima: 10, ordem: 1 },
      { editalId: edital.id, codigo: 'ambiental', nome: 'Potencial poluidor', notaMaxima: 7.5, ordem: 2 },
    ]);

    const salvo = await editais.findOneOrFail({
      where: { id: edital.id },
      relations: { etapas: true, criterios: true },
      order: { etapas: { ordem: 'ASC' }, criterios: { ordem: 'ASC' } },
    });
    expect(salvo.etapas.map((e) => e.fase)).toEqual([FaseEtapa.SUBMISSAO, FaseEtapa.VINCULO_PED]);
    expect(salvo.criterios.map((c) => c.notaMaxima)).toEqual([10, 7.5]);
  });

  it('recusa código de edital repetido e valores fora dos enums', async () => {
    await expect(novoEdital('186/2015')).rejects.toBeInstanceOf(QueryFailedError);
    await expect(
      dataSource.query(
        `INSERT INTO editais (codigo, tipo, titulo) VALUES ('1/2026', 'OUTRO', 'Inválido')`,
      ),
    ).rejects.toThrow(/invalid input value for enum/);
  });

  it.each([
    ['prazo zerado', '91/2026', { prazoRecursoDiasUteis: 0 }, /CHK_editais_prazos_positivos/],
    ['nota de corte acima de 100%', '92/2026', { notaCorteTotalPercentual: 101 }, /CHK_editais_notas_corte/],
    ['nota de corte negativa', '93/2026', { notaCorteCriterioPercentual: -1 }, /CHK_editais_notas_corte/],
  ])('recusa edital com %s', async (_caso, codigo, valores, restricao) => {
    await expect(novoEdital(codigo, valores)).rejects.toThrow(restricao);
  });

  it('recusa etapa e critério inconsistentes', async () => {
    const edital = await novoEdital('2/2026');
    await etapas.save({ editalId: edital.id, ordem: 1, nome: 'Submissão', fase: FaseEtapa.SUBMISSAO });

    await expect(
      etapas.save({ editalId: edital.id, ordem: 1, nome: 'Repetida', fase: FaseEtapa.AVALIACAO }),
    ).rejects.toThrow(/UQ_etapas_edital_ordem/);
    await expect(
      etapas.save({
        editalId: edital.id,
        ordem: 2,
        nome: 'Período invertido',
        fase: FaseEtapa.AVALIACAO,
        dataInicio: new Date('2026-12-10'),
        dataFim: new Date('2026-12-01'),
      }),
    ).rejects.toThrow(/CHK_etapas_periodo/);

    await criterios.save({ editalId: edital.id, codigo: 'mercado', nome: 'Mercado', notaMaxima: 10, ordem: 1 });
    await expect(
      criterios.save({ editalId: edital.id, codigo: 'mercado', nome: 'Outro', notaMaxima: 10, ordem: 2 }),
    ).rejects.toThrow(/UQ_criterios_edital_codigo/);
    await expect(
      criterios.save({ editalId: edital.id, codigo: 'equipe', nome: 'Equipe', notaMaxima: 0, ordem: 3 }),
    ).rejects.toThrow(/CHK_criterios_nota_maxima_positiva/);
  });

  it('remove etapas e critérios junto com o edital', async () => {
    const edital = await novoEdital('3/2026');
    await etapas.save({ editalId: edital.id, ordem: 1, nome: 'Submissão', fase: FaseEtapa.SUBMISSAO });
    await criterios.save({ editalId: edital.id, codigo: 'mercado', nome: 'Mercado', notaMaxima: 10, ordem: 1 });

    await editais.delete(edital.id);

    await expect(etapas.countBy({ editalId: edital.id })).resolves.toBe(0);
    await expect(criterios.countBy({ editalId: edital.id })).resolves.toBe(0);
  });

  it('a migration pode ser revertida e reaplicada', async () => {
    await dataSource.undoLastMigration();
    await expect(dataSource.query('SELECT 1 FROM editais')).rejects.toThrow(/does not exist/);

    await dataSource.runMigrations();
    await expect(editais.count()).resolves.toBe(0);
  });
});
