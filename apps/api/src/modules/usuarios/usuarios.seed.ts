import { CodigoPerfil, CodigoPermissao } from './usuarios.types';

export const PERFIS: Record<CodigoPerfil, string> = {
  PROPONENTE: 'Proponente',
  GESTOR: 'Gestor',
  AVALIADOR: 'Avaliador',
  AUDITOR: 'Auditor',
  ADMINISTRADOR: 'Administrador',
};

export const PERMISSOES: Record<CodigoPermissao, string> = {
  EDITAL_GERENCIAR: 'Cadastrar e editar editais',
  EDITAL_PUBLICAR: 'Publicar, suspender, encerrar e arquivar editais',
  PROPOSTA_SUBMETER: 'Elaborar e submeter propostas',
  PROPOSTA_TRIAR: 'Realizar a triagem documental das propostas',
  AVALIADOR_DESIGNAR: 'Designar avaliadores para propostas',
  AVALIACAO_REGISTRAR: 'Registrar notas e pareceres de propostas designadas',
  RESULTADO_DECIDIR: 'Registrar a decisão de resultado',
  RESULTADO_PUBLICAR: 'Publicar resultados',
  RESULTADO_HOMOLOGAR: 'Homologar resultados',
  RECURSO_PROTOCOLAR: 'Protocolar recurso contra resultado',
  RECURSO_JULGAR: 'Julgar recursos',
  AUDITORIA_CONSULTAR: 'Consultar a trilha de auditoria',
  USUARIO_GERENCIAR_PERFIL: 'Atribuir perfis a usuários',
};

// Mapeamento inicial; alterações devem entrar por nova migration.
export const PERMISSOES_POR_PERFIL: Record<CodigoPerfil, CodigoPermissao[]> = {
  PROPONENTE: ['PROPOSTA_SUBMETER', 'RECURSO_PROTOCOLAR'],
  GESTOR: [
    'EDITAL_GERENCIAR',
    'EDITAL_PUBLICAR',
    'PROPOSTA_TRIAR',
    'AVALIADOR_DESIGNAR',
    'RESULTADO_DECIDIR',
    'RESULTADO_PUBLICAR',
    'RESULTADO_HOMOLOGAR',
    'RECURSO_JULGAR',
  ],
  AVALIADOR: ['AVALIACAO_REGISTRAR'],
  AUDITOR: ['AUDITORIA_CONSULTAR'],
  ADMINISTRADOR: ['USUARIO_GERENCIAR_PERFIL', 'AUDITORIA_CONSULTAR'],
};

const texto = (valor: string) => `'${valor.replace(/'/g, "''")}'`;

// Idempotente: usado pela migration e, em desenvolvimento, após o synchronize.
export const SQL_PERFIS_E_PERMISSOES = [
  `INSERT INTO "perfis" ("codigo", "nome") VALUES ${Object.entries(PERFIS)
    .map(([codigo, nome]) => `(${texto(codigo)}, ${texto(nome)})`)
    .join(', ')} ON CONFLICT DO NOTHING;`,
  `INSERT INTO "permissoes" ("codigo", "descricao") VALUES ${Object.entries(PERMISSOES)
    .map(([codigo, descricao]) => `(${texto(codigo)}, ${texto(descricao)})`)
    .join(', ')} ON CONFLICT DO NOTHING;`,
  `INSERT INTO "perfis_permissoes" ("perfilCodigo", "permissaoCodigo") VALUES ${Object.entries(
    PERMISSOES_POR_PERFIL,
  )
    .flatMap(([perfil, permissoes]) =>
      permissoes.map((permissao) => `(${texto(perfil)}, ${texto(permissao)})`),
    )
    .join(', ')} ON CONFLICT DO NOTHING;`,
].join('\n');
