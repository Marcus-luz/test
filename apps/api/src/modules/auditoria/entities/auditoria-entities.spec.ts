import { DataSource, EntityMetadata, EntityTarget, ObjectLiteral } from 'typeorm';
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
import { EventoAuditoria } from './evento-auditoria.entity';
import { EventoSeguranca, ResultadoEventoSeguranca } from './evento-seguranca.entity';
import { Indicador } from '../../resultados/entities/indicador.entity';

type Entidade = EntityTarget<ObjectLiteral>;

class DataSourceSemConexao extends DataSource {
  carregarMetadados(): Promise<void> {
    return this.buildMetadatas();
  }
}

describe('Entidades de auditoria, segurança e indicadores (metadados)', () => {
  let dataSource: DataSourceSemConexao;

  beforeAll(async () => {
    dataSource = new DataSourceSemConexao({
      type: 'postgres',
      entities: [
        EventoAuditoria,
        EventoSeguranca,
        Indicador,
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

  it('mantém eventos vinculados sem permitir exclusão do ator ou da proposta', () => {
    const auditoria = metadados(EventoAuditoria);
    const seguranca = metadados(EventoSeguranca);

    expect(auditoria.tableName).toBe('eventos_auditoria');
    expect(auditoria.foreignKeys.map((fk) => fk.onDelete).sort()).toEqual(['RESTRICT', 'RESTRICT']);
    expect(auditoria.columns.map((column) => column.propertyName)).not.toContain('conteudo');

    expect(seguranca.tableName).toBe('eventos_seguranca');
    expect(seguranca.foreignKeys[0].onDelete).toBe('RESTRICT');
    expect(seguranca.findColumnWithPropertyName('resultado')?.enum).toEqual(
      Object.values(ResultadoEventoSeguranca),
    );
    expect(seguranca.findColumnWithPropertyName('enderecoIp')?.type).toBe('inet');
  });

  it('armazena indicadores agregados por edital e período, sem vínculo à proposta', () => {
    const indicador = metadados(Indicador);
    const chavesUnicas = indicador.uniques.find(
      (unique) => unique.name === 'UQ_indicadores_edital_periodo',
    );

    expect(indicador.tableName).toBe('indicadores');
    expect(chavesUnicas?.columns.map((column) => column.propertyName)).toEqual([
      'editalId',
      'periodoInicio',
      'periodoFim',
    ]);
    expect(indicador.foreignKeys.map((fk) => fk.referencedTablePath)).toEqual(['editais']);
    expect(indicador.checks.map((check) => check.name).sort()).toEqual([
      'CHK_indicadores_periodo',
      'CHK_indicadores_valores_nao_negativos',
    ]);
  });
});
