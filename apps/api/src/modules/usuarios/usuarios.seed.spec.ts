import {
  PERFIS,
  PERMISSOES,
  PERMISSOES_POR_PERFIL,
  SQL_PERFIS_E_PERMISSOES,
} from './usuarios.seed';
import { CODIGOS_PERFIL, CODIGOS_PERMISSAO } from './usuarios.types';

describe('dados iniciais de perfis e permissões', () => {
  it('cadastra exatamente os perfis do controle de acesso', () => {
    expect(Object.keys(PERFIS).sort()).toEqual([...CODIGOS_PERFIL].sort());
    expect(CODIGOS_PERFIL).toEqual([
      'PROPONENTE',
      'GESTOR',
      'AVALIADOR',
      'AUDITOR',
      'ADMINISTRADOR',
    ]);
  });

  it('descreve todas as permissões e atribui cada uma a algum perfil', () => {
    expect(Object.keys(PERMISSOES).sort()).toEqual([...CODIGOS_PERMISSAO].sort());

    const atribuidas = new Set(Object.values(PERMISSOES_POR_PERFIL).flat());
    expect([...atribuidas].sort()).toEqual([...CODIGOS_PERMISSAO].sort());
  });

  it('gera inserções idempotentes', () => {
    const insercoes = SQL_PERFIS_E_PERMISSOES.split('\n');

    expect(insercoes).toHaveLength(3);
    insercoes.forEach((sql) => expect(sql).toMatch(/ON CONFLICT DO NOTHING;$/));
    expect(SQL_PERFIS_E_PERMISSOES).toContain(`('GESTOR', 'EDITAL_GERENCIAR')`);
  });
});
