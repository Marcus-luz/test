import { DataSource, EntityMetadata, EntityTarget, ObjectLiteral } from 'typeorm';
import { EventoAuditoria } from '../../auditoria/entities/evento-auditoria.entity';
import { Criterio } from '../../editais/entities/criterio.entity';
import { Edital } from '../../editais/entities/edital.entity';
import { Etapa } from '../../editais/entities/etapa.entity';
import { Documento } from '../../propostas/entities/documento.entity';
import { Organizacao } from '../../propostas/entities/organizacao.entity';
import { Proponente } from '../../propostas/entities/proponente.entity';
import { Proposta } from '../../propostas/entities/proposta.entity';
import { Perfil } from '../../usuarios/entities/perfil.entity';
import { Permissao } from '../../usuarios/entities/permissao.entity';
import { Usuario } from '../../usuarios/entities/usuario.entity';
import { Notificacao } from '../../notificacoes/entities/notificacao.entity';
import { Homologacao } from './homologacao.entity';
import { Indicador } from './indicador.entity';
import { Recurso } from './recurso.entity';
import { Resultado } from './resultado.entity';

type Entidade = EntityTarget<ObjectLiteral>;

class DataSourceSemConexao extends DataSource {
  carregarMetadados(): Promise<void> {
    return this.buildMetadatas();
  }
}

describe('Entidades de resultados, recursos, homologações e notificações', () => {
  let dataSource: DataSourceSemConexao;

  beforeAll(async () => {
    dataSource = new DataSourceSemConexao({
      type: 'postgres',
      entities: [
        Resultado,
        Recurso,
        Homologacao,
        Notificacao,
        Indicador,
        EventoAuditoria,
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

  it('mantém resultados por proposta/fase e publicação atribuída a um gestor', () => {
    const resultado = metadados(Resultado);
    const unicoPorFase = resultado.uniques.find(
      (unique) => unique.name === 'UQ_resultados_proposta_fase',
    );

    expect(resultado.tableName).toBe('resultados');
    expect(unicoPorFase?.columns.map((column) => column.propertyName)).toEqual([
      'propostaId',
      'fase',
    ]);
    expect(resultado.foreignKeys.map((fk) => fk.onDelete)).toEqual(['RESTRICT', 'RESTRICT']);
    expect(resultado.checks.map((check) => check.name).sort()).toEqual([
      'CHK_resultados_classificacao_positiva',
      'CHK_resultados_pontuacao_nao_negativa',
      'CHK_resultados_publicacao',
    ]);
  });

  it('vincula recursos ao resultado, homologações ao edital e notificações ao evento auditado', () => {
    const recurso = metadados(Recurso);
    const homologacao = metadados(Homologacao);
    const notificacao = metadados(Notificacao);
    const recursoUnico = recurso.uniques.find((unique) => unique.name === 'UQ_recursos_resultado');
    const homologacaoUnica = homologacao.uniques.find(
      (unique) => unique.name === 'UQ_homologacoes_edital',
    );
    const notificacaoUnica = notificacao.uniques.find(
      (unique) => unique.name === 'UQ_notificacoes_evento_destinatario',
    );

    expect(recurso.tableName).toBe('recursos');
    expect(recursoUnico?.columns.map((column) => column.propertyName)).toEqual(['resultadoId']);
    expect(recurso.checks.map((check) => check.name).sort()).toEqual([
      'CHK_recursos_decisao',
      'CHK_recursos_fundamentacao_nao_vazia',
    ]);

    expect(homologacao.tableName).toBe('homologacoes');
    expect(homologacaoUnica?.columns.map((column) => column.propertyName)).toEqual(['editalId']);

    expect(notificacao.tableName).toBe('notificacoes');
    expect(notificacaoUnica?.columns.map((column) => column.propertyName)).toEqual([
      'eventoAuditoriaId',
      'destinatarioId',
    ]);
    expect(notificacao.foreignKeys.map((fk) => fk.onDelete)).toEqual(['RESTRICT', 'RESTRICT']);
    expect(notificacao.checks.map((check) => check.name).sort()).toEqual([
      'CHK_notificacoes_status_envio',
      'CHK_notificacoes_tentativas',
      'CHK_notificacoes_transicao_status',
    ]);
    expect(notificacao.indices.map((index) => index.name).sort()).toContain(
      'IDX_notificacoes_destinatario_criada',
    );
    expect(notificacao.findColumnWithPropertyName('statusNovo')?.enumName).toBe(
      'propostas_status_enum',
    );
  });
});
