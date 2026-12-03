import { DataSource, QueryFailedError } from 'typeorm';
import { CriarUsuariosPerfisPermissoes1794096000000 } from '../../database/migrations/1794096000000-CriarUsuariosPerfisPermissoes';
import { Perfil } from './entities/perfil.entity';
import { Permissao } from './entities/permissao.entity';
import { Usuario } from './entities/usuario.entity';
import { PERMISSOES_POR_PERFIL } from './usuarios.seed';

// Requer um PostgreSQL descartável: o schema é apagado a cada execução.
const databaseUrl = process.env.TEST_DATABASE_URL;

describe('Usuários, perfis e permissões (PostgreSQL)', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    if (!databaseUrl) {
      throw new Error('Defina TEST_DATABASE_URL para executar os testes de integração.');
    }
    dataSource = await new DataSource({
      type: 'postgres',
      url: databaseUrl,
      entities: [Usuario, Perfil, Permissao],
      migrations: [CriarUsuariosPerfisPermissoes1794096000000],
      dropSchema: true,
    }).initialize();
    await dataSource.runMigrations();
  });

  afterAll(async () => {
    await dataSource?.destroy();
  });

  it('a migration produz exatamente o schema das entidades', async () => {
    const pendencias = await dataSource.driver.createSchemaBuilder().log();

    expect(pendencias.upQueries.map((q) => q.query)).toEqual([]);
  });

  it('cadastra os perfis com suas permissões', async () => {
    const perfis = await dataSource
      .getRepository(Perfil)
      .find({ relations: { permissoes: true }, order: { codigo: 'ASC' } });

    expect(perfis.map((p) => p.codigo)).toEqual([
      'ADMINISTRADOR',
      'AUDITOR',
      'AVALIADOR',
      'GESTOR',
      'PROPONENTE',
    ]);
    for (const perfil of perfis) {
      expect(perfil.permissoes.map((p) => p.codigo).sort()).toEqual(
        [...PERMISSOES_POR_PERFIL[perfil.codigo]].sort(),
      );
    }
  });

  it('cria usuário como Proponente por padrão, com um único perfil', async () => {
    const usuarios = dataSource.getRepository(Usuario);
    const criado = await usuarios.save(
      usuarios.create({ nome: 'Ana Souza', email: 'ana@example.com' }),
    );

    const usuario = await usuarios.findOneOrFail({
      where: { id: criado.id },
      relations: { perfil: true },
    });
    expect(usuario.perfil.codigo).toBe('PROPONENTE');
    expect(usuario.ativo).toBe(true);
    expect(usuario.googleSub).toBeNull();
  });

  it('troca de perfil substitui o anterior', async () => {
    const usuarios = dataSource.getRepository(Usuario);
    const usuario = await usuarios.findOneByOrFail({ email: 'ana@example.com' });

    await usuarios.update(usuario.id, { perfilCodigo: 'GESTOR' });

    await expect(usuarios.findOneByOrFail({ id: usuario.id })).resolves.toMatchObject({
      perfilCodigo: 'GESTOR',
    });
  });

  it('recusa e-mail ou conta Google repetidos', async () => {
    const usuarios = dataSource.getRepository(Usuario);
    await usuarios.insert({ nome: 'Bruno', email: 'bruno@example.com', googleSub: 'google-1' });

    await expect(
      usuarios.insert({ nome: 'Outro', email: 'bruno@example.com' }),
    ).rejects.toBeInstanceOf(QueryFailedError);
    await expect(
      usuarios.insert({ nome: 'Outro', email: 'outro@example.com', googleSub: 'google-1' }),
    ).rejects.toBeInstanceOf(QueryFailedError);
  });

  it('recusa perfil inexistente e impede remover perfil em uso', async () => {
    await expect(
      dataSource.query(
        `INSERT INTO usuarios (nome, email, "perfilCodigo") VALUES ('X', 'x@example.com', 'COMITE')`,
      ),
    ).rejects.toThrow(/foreign key/);
    await expect(dataSource.query(`DELETE FROM perfis WHERE codigo = 'GESTOR'`)).rejects.toThrow(
      /foreign key/,
    );
  });

  it('a migration pode ser revertida e reaplicada', async () => {
    await dataSource.query('DELETE FROM usuarios');
    await dataSource.undoLastMigration();
    await expect(dataSource.query('SELECT 1 FROM perfis')).rejects.toThrow(/does not exist/);

    await dataSource.runMigrations();
    await expect(dataSource.getRepository(Perfil).count()).resolves.toBe(5);
  });
});
