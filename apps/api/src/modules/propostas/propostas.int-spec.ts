import { DataSource, QueryFailedError } from 'typeorm';
import { CriarUsuariosPerfisPermissoes1794096000000 } from '../../database/migrations/1794096000000-CriarUsuariosPerfisPermissoes';
import { CriarEditaisEtapasCriterios1794182400000 } from '../../database/migrations/1794182400000-CriarEditaisEtapasCriterios';
import { CriarPropostasProponentesOrganizacoesDocumentos1794268800000 } from '../../database/migrations/1794268800000-CriarPropostasProponentesOrganizacoesDocumentos';
import { TipoEdital } from '../editais/editais.types';
import { Criterio } from '../editais/entities/criterio.entity';
import { Edital } from '../editais/entities/edital.entity';
import { Etapa } from '../editais/entities/etapa.entity';
import { Perfil } from '../usuarios/entities/perfil.entity';
import { Permissao } from '../usuarios/entities/permissao.entity';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { Documento } from './entities/documento.entity';
import { Organizacao } from './entities/organizacao.entity';
import { Proponente } from './entities/proponente.entity';
import { Proposta } from './entities/proposta.entity';
import {
  PapelProponente,
  SituacaoDocumento,
  StatusProposta,
  TipoDocumento,
} from './propostas.types';

// Requer um PostgreSQL descartável: o schema é apagado a cada execução.
const databaseUrl = process.env.TEST_DATABASE_URL;

describe('Propostas, proponentes, organizações e documentos (PostgreSQL)', () => {
  let dataSource: DataSource;
  let editalId: string;
  let autorId: string;

  const violacao = (nome: string) =>
    expect.objectContaining({
      constructor: QueryFailedError,
      driverError: expect.objectContaining({ constraint: nome }),
    });

  const novaProposta = (dados: Partial<Proposta> = {}) =>
    dataSource
      .getRepository(Proposta)
      .save(
        dataSource
          .getRepository(Proposta)
          .create({ editalId, autorId, titulo: 'Sensor agrícola', ...dados }),
      );

  beforeAll(async () => {
    if (!databaseUrl) {
      throw new Error('Defina TEST_DATABASE_URL para executar os testes de integração.');
    }
    dataSource = await new DataSource({
      type: 'postgres',
      url: databaseUrl,
      entities: [
        Usuario,
        Perfil,
        Permissao,
        Edital,
        Etapa,
        Criterio,
        Proposta,
        Proponente,
        Organizacao,
        Documento,
      ],
      migrations: [
        CriarUsuariosPerfisPermissoes1794096000000,
        CriarEditaisEtapasCriterios1794182400000,
        CriarPropostasProponentesOrganizacoesDocumentos1794268800000,
      ],
      dropSchema: true,
    }).initialize();
    await dataSource.runMigrations();

    const edital = await dataSource.getRepository(Edital).save({
      codigo: '186/2015',
      tipo: TipoEdital.INCUBACAO,
      titulo: 'Edital de incubação',
    });
    const autor = await dataSource
      .getRepository(Usuario)
      .save({ nome: 'Ana Souza', email: 'ana@example.com' });
    editalId = edital.id;
    autorId = autor.id;
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('a migration produz exatamente o schema das entidades', async () => {
    const pendencias = await dataSource.driver.createSchemaBuilder().log();

    expect(pendencias.upQueries.map((q) => q.query)).toEqual([]);
  });

  it('cria proposta como rascunho, sem protocolo e na versão 1', async () => {
    const proposta = await novaProposta();

    expect(proposta.status).toBe(StatusProposta.RASCUNHO);
    expect(proposta.protocolo).toBeNull();
    expect(proposta.versao).toBe(1);
  });

  it('exige protocolo e data para sair do rascunho', async () => {
    await expect(novaProposta({ status: StatusProposta.SUBMETIDA })).rejects.toEqual(
      violacao('CHK_propostas_submissao'),
    );

    const submetida = await novaProposta({
      status: StatusProposta.SUBMETIDA,
      protocolo: 'PEP-2026-000001',
      submetidaEm: new Date(),
    });
    expect(submetida.protocolo).toBe('PEP-2026-000001');
  });

  it('cadastra responsável, sócio e equipe, com um único responsável por proposta', async () => {
    const proposta = await novaProposta();
    const proponentes = dataSource.getRepository(Proponente);
    const base = { propostaId: proposta.id, nome: 'Pessoa' };

    await proponentes.save([
      {
        ...base,
        papel: PapelProponente.RESPONSAVEL,
        cpf: '11144477735',
        email: 'ana@example.com',
        usuarioId: autorId,
      },
      { ...base, papel: PapelProponente.SOCIO, cpf: '22233344405' },
      { ...base, papel: PapelProponente.MEMBRO_EQUIPE, cpf: '33344455506', funcao: 'CTO' },
    ]);

    await expect(
      proponentes.save({
        ...base,
        papel: PapelProponente.RESPONSAVEL,
        cpf: '44455566607',
        email: 'b@example.com',
      }),
    ).rejects.toEqual(violacao('UQ_proponentes_responsavel'));
    await expect(
      proponentes.save({ ...base, papel: PapelProponente.SOCIO, cpf: '22233344405' }),
    ).rejects.toEqual(violacao('UQ_proponentes_proposta_cpf'));
    await expect(
      proponentes.save({ ...base, papel: PapelProponente.SOCIO, cpf: '222.333.444' }),
    ).rejects.toEqual(violacao('CHK_proponentes_cpf_formato'));
  });

  it('exige e-mail do responsável', async () => {
    const proposta = await novaProposta();

    await expect(
      dataSource.getRepository(Proponente).save({
        propostaId: proposta.id,
        papel: PapelProponente.RESPONSAVEL,
        nome: 'Sem e-mail',
        cpf: '11144477735',
      }),
    ).rejects.toEqual(violacao('CHK_proponentes_email_responsavel'));
  });

  it('aceita organização sem CNPJ (RN03) e só uma por proposta', async () => {
    const proposta = await novaProposta();
    const organizacoes = dataSource.getRepository(Organizacao);

    const organizacao = await organizacoes.save({ propostaId: proposta.id, nome: 'AgroSense' });
    expect(organizacao.cnpj).toBeNull();

    await expect(
      organizacoes.save({ propostaId: proposta.id, nome: 'Outra' }),
    ).rejects.toBeInstanceOf(QueryFailedError);
    const outra = await novaProposta();
    await expect(
      organizacoes.save({ propostaId: outra.id, nome: 'AgroSense', cnpj: '12.345.678/000' }),
    ).rejects.toEqual(violacao('CHK_organizacoes_cnpj_formato'));
  });

  it('registra documento pendente e exige data ao recebê-lo', async () => {
    const proposta = await novaProposta();
    const documentos = dataSource.getRepository(Documento);

    const documento = await documentos.save({
      propostaId: proposta.id,
      tipo: TipoDocumento.PLANO_DE_NEGOCIOS,
      descricao: 'Plano de Negócios',
    });
    expect(documento.situacao).toBe(SituacaoDocumento.PENDENTE);

    await expect(
      documentos.save({ ...documento, situacao: SituacaoDocumento.RECEBIDO }),
    ).rejects.toEqual(violacao('CHK_documentos_recebimento'));
    await expect(documentos.save({ ...documento, hashSha256: 'nao-e-hash' })).rejects.toEqual(
      violacao('CHK_documentos_hash_formato'),
    );
  });

  it('apaga os dependentes com a proposta e impede apagar edital com propostas', async () => {
    const proposta = await novaProposta();
    await dataSource.getRepository(Organizacao).save({ propostaId: proposta.id, nome: 'X' });
    await dataSource.getRepository(Documento).save({
      propostaId: proposta.id,
      tipo: TipoDocumento.CERTIDAO,
      descricao: 'Certidão',
    });

    await dataSource.getRepository(Proposta).delete(proposta.id);
    expect(await dataSource.getRepository(Organizacao).countBy({ propostaId: proposta.id })).toBe(
      0,
    );
    expect(await dataSource.getRepository(Documento).countBy({ propostaId: proposta.id })).toBe(0);

    await expect(dataSource.getRepository(Edital).delete(editalId)).rejects.toEqual(
      violacao('FK_871d2db2f4869c3fcf2fd510cc7'),
    );
  });

  it('a migration pode ser revertida', async () => {
    await dataSource.undoLastMigration();
    const tabelas: { table_name: string }[] = await dataSource.query(
      `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`,
    );
    expect(tabelas.map((t) => t.table_name)).not.toEqual(expect.arrayContaining(['propostas']));
    expect(tabelas.map((t) => t.table_name)).toContain('editais');
    await dataSource.runMigrations();
  });
});
