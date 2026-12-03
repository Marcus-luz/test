import { DataSource, EntityMetadata, EntityTarget, ObjectLiteral } from 'typeorm';
import { Criterio } from '../../editais/entities/criterio.entity';
import { Edital } from '../../editais/entities/edital.entity';
import { Etapa } from '../../editais/entities/etapa.entity';
import { Perfil } from '../../usuarios/entities/perfil.entity';
import { Permissao } from '../../usuarios/entities/permissao.entity';
import { Usuario } from '../../usuarios/entities/usuario.entity';
import { SituacaoDocumento, StatusProposta } from '../propostas.types';
import { Documento } from './documento.entity';
import { Organizacao } from './organizacao.entity';
import { Proponente } from './proponente.entity';
import { Proposta } from './proposta.entity';

type Entidade = EntityTarget<ObjectLiteral>;

// Monta só os metadados do TypeORM, sem conectar ao banco.
class DataSourceSemConexao extends DataSource {
  carregarMetadados(): Promise<void> {
    return this.buildMetadatas();
  }
}

describe('Entidades de propostas (metadados)', () => {
  let dataSource: DataSourceSemConexao;

  beforeAll(async () => {
    dataSource = new DataSourceSemConexao({
      type: 'postgres',
      entities: [
        Proposta,
        Proponente,
        Organizacao,
        Documento,
        Edital,
        Etapa,
        Criterio,
        Usuario,
        Perfil,
        Permissao,
      ],
    });
    await dataSource.carregarMetadados();
  });

  const metadados = (entidade: Entidade): EntityMetadata => dataSource.getMetadata(entidade);

  const chaveEstrangeira = (entidade: Entidade, coluna: string) => {
    const fk = metadados(entidade).foreignKeys.find((f) => f.columnNames.includes(coluna));
    if (!fk) throw new Error(`FK ${coluna} não encontrada`);
    return fk;
  };

  it('usa as tabelas esperadas', () => {
    expect(metadados(Proposta).tableName).toBe('propostas');
    expect(metadados(Proponente).tableName).toBe('proponentes');
    expect(metadados(Organizacao).tableName).toBe('organizacoes');
    expect(metadados(Documento).tableName).toBe('documentos');
  });

  it('impede apagar edital ou usuário que tenha propostas', () => {
    expect(chaveEstrangeira(Proposta, 'editalId').referencedTablePath).toBe('editais');
    expect(chaveEstrangeira(Proposta, 'editalId').onDelete).toBe('RESTRICT');
    expect(chaveEstrangeira(Proposta, 'autorId').referencedTablePath).toBe('usuarios');
    expect(chaveEstrangeira(Proposta, 'autorId').onDelete).toBe('RESTRICT');
  });

  it('apaga proponentes, organização e documentos junto com a proposta', () => {
    for (const entidade of [Proponente, Organizacao, Documento]) {
      const fk = chaveEstrangeira(entidade, 'propostaId');
      expect(fk.referencedTablePath).toBe('propostas');
      expect(fk.onDelete).toBe('CASCADE');
    }
  });

  it('mantém o proponente quando a conta do usuário é removida', () => {
    expect(chaveEstrangeira(Proponente, 'usuarioId').onDelete).toBe('SET NULL');
  });

  it('nasce como rascunho, sem protocolo, com controle de versão', () => {
    const proposta = metadados(Proposta);
    expect(proposta.findColumnWithPropertyName('status')?.default).toBe(StatusProposta.RASCUNHO);
    expect(proposta.findColumnWithPropertyName('protocolo')?.isNullable).toBe(true);
    expect(proposta.versionColumn?.propertyName).toBe('versao');
  });

  it('aceita proposta sem CNPJ (RN03)', () => {
    expect(metadados(Organizacao).findColumnWithPropertyName('cnpj')?.isNullable).toBe(true);
  });

  it('permite uma única organização e um único responsável por proposta', () => {
    const organizacaoUnica = metadados(Organizacao).uniques.some(
      (u) => u.columns.length === 1 && u.columns[0].propertyName === 'propostaId',
    );
    expect(organizacaoUnica).toBe(true);

    const responsavel = metadados(Proponente).indices.find(
      (i) => i.name === 'UQ_proponentes_responsavel',
    );
    expect(responsavel?.isUnique).toBe(true);
    expect(responsavel?.where).toBe(`"papel" = 'RESPONSAVEL'`);
  });

  it('documento começa pendente', () => {
    expect(metadados(Documento).findColumnWithPropertyName('situacao')?.default).toBe(
      SituacaoDocumento.PENDENTE,
    );
  });

  it('declara as restrições de formato e consistência', () => {
    const checks = (entidade: Entidade) =>
      metadados(entidade)
        .checks.map((c) => c.name)
        .sort();

    expect(checks(Proposta)).toEqual([
      'CHK_propostas_indicadores_nao_negativos',
      'CHK_propostas_submissao',
    ]);
    expect(checks(Proponente)).toEqual([
      'CHK_proponentes_cpf_formato',
      'CHK_proponentes_email_responsavel',
    ]);
    expect(checks(Organizacao)).toEqual([
      'CHK_organizacoes_cnpj_formato',
      'CHK_organizacoes_uf_formato',
    ]);
    expect(checks(Documento)).toEqual([
      'CHK_documentos_hash_formato',
      'CHK_documentos_recebimento',
      'CHK_documentos_tamanho_positivo',
    ]);
  });
});
