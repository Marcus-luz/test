import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { PlanoProposta } from './entities/plano-proposta.entity';
import { VersaoPlano } from './entities/versao-plano.entity';
import { SalvarPlanoDto } from './dto/plano.dto';
import { TipoEdital } from '../editais/editais.types';
import { AuditoriaService } from '../auditoria/auditoria.service';
import { ContextoAuditoria } from '../auditoria/auditoria-request';
import { TipoDocumento, StatusProposta } from './propostas.types';
import { Proposta } from './entities/proposta.entity';
import { Organizacao } from './entities/organizacao.entity';
import { Proponente } from './entities/proponente.entity';
import { Edital } from '../editais/entities/edital.entity';
import { SituacaoEdital } from '../editais/editais.types';
import { CriarRascunhoDto } from './dto/criar-rascunho.dto';
import { AtualizarRascunhoDto, OrganizacaoDto, ProponenteDto } from './dto/atualizar-rascunho.dto';
import { Documento } from './entities/documento.entity';
import { SituacaoDocumento } from './propostas.types';
import { ArquivoEnviado, ArquivosPropostas, corrigirNomeArquivo } from './arquivos-propostas';
import { randomUUID } from 'node:crypto';

function dadosProposta(p: Proposta) {
  const {
    titulo,
    resumo,
    areaTecnologica,
    potencialEmpregos,
    rendaPotencialMensal,
    investimentoPrevisto,
  } = p;
  return {
    titulo,
    resumo,
    areaTecnologica,
    potencialEmpregos,
    rendaPotencialMensal,
    investimentoPrevisto,
  };
}

function validarDocumentoFiscal(valor: string, cnpj = false) {
  const digitos = valor.replace(/[./\s-]/g, '');
  const pesos = cnpj ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [10, 9, 8, 7, 6, 5, 4, 3, 2];
  const calcular = (lista: number[]) => {
    const resto = lista.reduce((total, peso, i) => total + peso * Number(digitos[i]), 0) % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  if (
    !/^\d+$/.test(digitos) ||
    /^([0-9])\1+$/.test(digitos) ||
    digitos.length !== pesos.length + 2 ||
    Number(digitos.at(-2)) !== calcular(pesos) ||
    Number(digitos.at(-1)) !== calcular([cnpj ? 6 : 11, ...pesos])
  ) {
    throw new BadRequestException(cnpj ? 'CNPJ inválido.' : 'CPF inválido.');
  }
  return digitos;
}

@Injectable()
export class PropostasService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly arquivos: ArquivosPropostas,
    private readonly auditoria: AuditoriaService,
  ) {}

  private async bloquear(manager: EntityManager, id: string, autorId: string, versao?: number) {
    const proposta = await manager.getRepository(Proposta).findOne({
      where: { id, autorId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!proposta) throw new NotFoundException('Proposta não encontrada.');
    // PENDENTE: integrar a reabertura formal quando a triagem do P4 estiver disponível.
    if (proposta.status === StatusProposta.AJUSTE_SOLICITADO) {
      const ajuste = await manager.getRepository('Ajuste').findOne({ where: { propostaId: id, status: 'PENDENTE' } as never });
      if (ajuste && new Date((ajuste as { prazo: Date }).prazo) >= new Date()) return proposta;
      throw new ConflictException('O prazo para corrigir a proposta terminou.');
    }
    if (proposta.status !== StatusProposta.RASCUNHO) {
      throw new ConflictException('Somente rascunhos ou propostas com ajuste pendente podem ser alterados.');
    }
    if (versao !== undefined && proposta.versao !== versao) {
      throw new ConflictException('Versão desatualizada. Recarregue a proposta.');
    }
    return proposta;
  }

  private async editar<T>(
    id: string,
    autorId: string,
    versao: number,
    tipo: string,
    contexto: ContextoAuditoria,
    alterar: (manager: EntityManager, proposta: Proposta) => Promise<T>,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const proposta = await this.bloquear(manager, id, autorId, versao);
      const dados = await alterar(manager, proposta);
      await manager
        .getRepository(Proposta)
        .update(id, { ...dadosProposta(proposta), versao: versao + 1 });
      await this.auditoria.registrar(manager, { ...contexto, atorId: autorId, tipo, recursoTipo: 'PROPOSTA', recursoId: id, propostaId: id });
      return { ...dados, versao: versao + 1 };
    });
  }

  private async salvarOrganizacao(manager: EntityManager, id: string, dto: OrganizacaoDto) {
    const repo = manager.getRepository(Organizacao);
    const atual = (await repo.findOneBy({ propostaId: id })) ?? repo.create({ propostaId: id });
    const cnpj = dto.cnpj == null ? dto.cnpj : validarDocumentoFiscal(dto.cnpj, true);
    const uf = dto.uf?.trim().toUpperCase() ?? dto.uf;
    if (uf != null && !/^[A-Z]{2}$/.test(uf))
      throw new BadRequestException('Informe uma UF com duas letras.');
    if (!dto.nome.trim()) throw new BadRequestException('Informe o nome da organização.');
    if (cnpj !== undefined && cnpj !== atual.cnpj) atual.cnpjInformadoEm = cnpj ? new Date() : null;
    return repo.save(repo.merge(atual, { ...dto, cnpj, uf, nome: dto.nome.trim() }));
  }

  organizacao(id: string, autor: string, versao: number, dto: OrganizacaoDto, contexto: ContextoAuditoria) {
    return this.editar(id, autor, versao, 'PROPOSTA_ORGANIZACAO_SALVA', contexto, async (manager) => ({
      organizacao: await this.salvarOrganizacao(manager, id, dto),
    }));
  }

  private async salvarPessoa(
    manager: EntityManager,
    id: string,
    autor: string,
    dto: ProponenteDto,
    pid?: string,
  ) {
    const repo = manager.getRepository(Proponente);
    const atual = pid ? await repo.findOneBy({ id: pid, propostaId: id }) : null;
    if (pid && !atual) throw new NotFoundException('Proponente não encontrado.');
    const responsavel = dto.papel === 'RESPONSAVEL';
    if (atual?.papel === 'RESPONSAVEL' && !responsavel) {
      throw new ConflictException('O responsável não pode ser removido.');
    }
    if (!dto.nome.trim() || (responsavel && !dto.email)) {
      throw new BadRequestException('Informe o nome e, para o responsável, o e-mail.');
    }
    const cpf = validarDocumentoFiscal(dto.cpf);
    const pessoas = await repo.findBy({ propostaId: id });
    if (pessoas.some((p) => p.id !== pid && p.cpf === cpf)) {
      throw new ConflictException('CPF já cadastrado nesta proposta.');
    }
    if (responsavel && pessoas.some((p) => p.id !== pid && p.papel === 'RESPONSAVEL')) {
      throw new ConflictException('A proposta já tem um responsável.');
    }
    return repo.save(
      repo.merge(atual ?? repo.create({ propostaId: id }), {
        ...dto,
        cpf,
        nome: dto.nome.trim(),
        usuarioId: responsavel ? autor : (atual?.usuarioId ?? null),
      }),
    );
  }

  pessoa(id: string, autor: string, versao: number, dto: Partial<ProponenteDto>, contexto: ContextoAuditoria, pid?: string) {
    return this.editar(id, autor, versao, 'PROPOSTA_PROPONENTE_SALVO', contexto, async (manager) => {
      const atual = pid
        ? await manager.getRepository(Proponente).findOneBy({ id: pid, propostaId: id })
        : null;
      if (pid && !atual) throw new NotFoundException('Proponente não encontrado.');
      const { papel, nome, cpf, email, telefone, funcao } = { ...atual, ...dto };
      if (!papel || !nome || !cpf) throw new BadRequestException('Informe papel, nome e CPF.');
      return {
        proponente: await this.salvarPessoa(
          manager,
          id,
          autor,
          { papel, nome, cpf, email, telefone, funcao },
          pid,
        ),
      };
    });
  }

  removerPessoa(id: string, autor: string, versao: number, pid: string, contexto: ContextoAuditoria) {
    return this.editar(id, autor, versao, 'PROPOSTA_PROPONENTE_REMOVIDO', contexto, async (manager) => {
      const repo = manager.getRepository(Proponente);
      const pessoa = await repo.findOneBy({ id: pid, propostaId: id });
      if (!pessoa) throw new NotFoundException('Proponente não encontrado.');
      if (pessoa.papel === 'RESPONSAVEL')
        throw new ConflictException('O responsável não pode ser removido.');
      await repo.delete(pid);
      return { id: pid };
    });
  }

  salvarPlano(id: string, autor: string, dto: SalvarPlanoDto, contexto: ContextoAuditoria) {
    return this.editar(id, autor, dto.versao, 'PROPOSTA_PLANO_SALVO', contexto, async (manager, proposta) => {
      const edital = await manager.getRepository(Edital).findOneByOrFail({ id: proposta.editalId });
      // PENDENTE: definir os campos estruturados do Projeto de Pesquisa.
      if (edital.tipo === TipoEdital.ASSOCIADA)
        throw new BadRequestException('Anexe o Projeto de Pesquisa em PDF.');
      await manager
        .getRepository(PlanoProposta)
        .upsert({ propostaId: id, conteudo: dto.conteudo }, ['propostaId']);
      return { plano: dto.conteudo };
    });
  }

  async anexar(
    id: string,
    autor: string,
    versao: number,
    tipo: TipoDocumento,
    descricao: string,
    arquivo: ArquivoEnviado,
    contexto: ContextoAuditoria,
    anterior?: string,
  ) {
    const metadados = this.arquivos.validar(arquivo);
    const novoId = randomUUID();
    try {
      const resultado = await this.editar(
        id,
        autor,
        versao,
        anterior ? 'DOCUMENTO_SUBSTITUIDO' : 'DOCUMENTO_ANEXADO',
        contexto,
        async (manager) => {
          const repo = manager.getRepository(Documento);
          if (anterior && !(await repo.findOneBy({ id: anterior, propostaId: id }))) {
            throw new NotFoundException('Documento não encontrado.');
          }
          await this.arquivos.gravar(novoId, arquivo.buffer);
          const documento = await repo.save({
            id: novoId,
            propostaId: id,
            tipo,
            descricao,
            ...metadados,
            situacao: SituacaoDocumento.RECEBIDO,
            recebidoEm: new Date(),
          });
          if (anterior) await repo.delete(anterior);
          return { documento };
        },
      );
      if (anterior) await this.arquivos.remover(anterior);
      return resultado;
    } catch (erro) {
      await this.arquivos.remover(novoId);
      throw erro;
    }
  }

  async baixar(id: string, autor: string, did: string) {
    const proposta = await this.dataSource
      .getRepository(Proposta)
      .findOneBy({ id, autorId: autor });
    if (!proposta) throw new NotFoundException('Proposta não encontrada.');
    const documento = await this.dataSource
      .getRepository(Documento)
      .findOneBy({ id: did, propostaId: id });
    if (!documento?.hashSha256 || !documento.nomeArquivo || documento.expurgadoEm) {
      throw new NotFoundException('Arquivo indisponível.');
    }
    return {
      nome: corrigirNomeArquivo(documento.nomeArquivo),
      buffer: await this.arquivos.ler(did, documento.hashSha256),
    };
  }

  async removerDocumento(id: string, autor: string, versao: number, did: string, contexto: ContextoAuditoria) {
    const resultado = await this.editar(
      id,
      autor,
      versao,
      'DOCUMENTO_REMOVIDO',
      contexto,
      async (manager) => {
        const apagado = await manager.getRepository(Documento).delete({ id: did, propostaId: id });
        if (!apagado.affected) throw new NotFoundException('Documento não encontrado.');
        return { id: did };
      },
    );
    await this.arquivos.remover(did);
    return resultado;
  }

  async criarRascunho(autorId: string, dto: CriarRascunhoDto, contexto: ContextoAuditoria) {
    if (!dto.titulo.trim()) throw new BadRequestException('Informe o título da proposta.');
    const edital = await this.dataSource
      .getRepository(Edital)
      .findOne({ where: { id: dto.editalId, situacao: SituacaoEdital.PUBLICADO } });
    if (!edital) throw new NotFoundException('Edital publicado não encontrado.');
    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(Proposta);
      const rascunho = await repo.save(
        repo.create({
          editalId: edital.id,
          autorId,
          titulo: dto.titulo.trim(),
          resumo: null,
          areaTecnologica: null,
          potencialEmpregos: null,
          rendaPotencialMensal: null,
          investimentoPrevisto: null,
          status: StatusProposta.RASCUNHO,
          protocolo: null,
          submetidaEm: null,
        }),
      );
      await this.auditoria.registrar(manager, { ...contexto, atorId: autorId, tipo: 'PROPOSTA_CRIADA', recursoTipo: 'PROPOSTA', recursoId: rascunho.id, propostaId: rascunho.id });
      return {
        id: rascunho.id,
        editalId: rascunho.editalId,
        titulo: rascunho.titulo,
        status: rascunho.status,
        versao: rascunho.versao,
      };
    });
  }

  listarMinhas(autorId: string) {
    return this.dataSource.getRepository(Proposta).find({
      where: { autorId },
      select: {
        id: true,
        editalId: true,
        titulo: true,
        resumo: true,
        status: true,
        protocolo: true,
        versao: true,
        criadoEm: true,
        atualizadoEm: true,
      },
      order: { atualizadoEm: 'DESC' },
    });
  }

  async obter(id: string, autorId: string) {
    const proposta = await this.dataSource.getRepository(Proposta).findOne({
      where: { id, autorId },
      relations: { edital: true, proponentes: true, organizacao: true, documentos: true },
    });
    if (!proposta) throw new NotFoundException('Proposta não encontrada.');
    const { autorId: dono, edital, proponentes, ...dados } = proposta;
    void dono;
    const plano = await this.dataSource.getRepository(PlanoProposta).findOneBy({ propostaId: id });
    return {
      ...dados,
      edital: {
        id: edital.id,
        codigo: edital.codigo,
        titulo: edital.titulo,
        situacao: edital.situacao,
        tipo: edital.tipo,
      },
      plano: plano?.conteudo ?? null,
      proponentes: proponentes.map(({ id, papel, nome, cpf, email, telefone, funcao }) => ({
        id,
        papel,
        nome,
        cpf,
        email,
        telefone,
        funcao,
      })),
    };
  }

  async atualizarRascunho(id: string, autorId: string, dto: AtualizarRascunhoDto, contexto: ContextoAuditoria) {
    return this.editar(
      id,
      autorId,
      dto.versao,
      'PROPOSTA_RASCUNHO_ATUALIZADO',
      contexto,
      async (manager, proposta) => {
        const { organizacao, proponentes, ...campos } = dto;
        if (typeof campos.titulo === 'string' && !campos.titulo.trim()) {
          throw new BadRequestException('Informe o título da proposta.');
        }
        const dados = dadosProposta(proposta);
        for (const chave of Object.keys(dados) as (keyof typeof dados)[]) {
          if (campos[chave] !== undefined && !(chave === 'titulo' && campos[chave] === null)) {
            Object.assign(proposta, { [chave]: campos[chave] });
          }
        }
        if (organizacao) await this.salvarOrganizacao(manager, id, organizacao);
        if (proponentes) {
          const repo = manager.getRepository(Proponente);
          const atuais = await repo.findBy({ propostaId: id });
          const responsaveis = proponentes.filter((p) => p.papel === 'RESPONSAVEL');
          if (
            responsaveis.length > 1 ||
            (!responsaveis.length && atuais.some((p) => p.papel === 'RESPONSAVEL'))
          ) {
            throw new ConflictException('Mantenha um único responsável pela proposta.');
          }
          const cpfs = proponentes.map((p) => validarDocumentoFiscal(p.cpf));
          if (new Set(cpfs).size !== cpfs.length)
            throw new ConflictException('CPF repetido na proposta.');
          for (const atual of atuais) {
            if (atual.papel !== 'RESPONSAVEL' && !cpfs.includes(atual.cpf))
              await repo.delete(atual.id);
          }
          for (const [i, pessoa] of proponentes.entries()) {
            const atual = atuais.find((p) =>
              pessoa.papel === 'RESPONSAVEL'
                ? p.papel === 'RESPONSAVEL'
                : p.papel !== 'RESPONSAVEL' && p.cpf === cpfs[i],
            );
            await this.salvarPessoa(manager, id, autorId, pessoa, atual?.id);
          }
        }
        return {
          id,
          editalId: proposta.editalId,
          status: proposta.status,
          ...dadosProposta(proposta),
        };
      },
    );
  }

  async submeter(propostaId: string, autorId: string, contexto: ContextoAuditoria) {
    const resultado = await this.dataSource.transaction(async (manager) => {
      const propostas = manager.getRepository(Proposta);
      await this.bloquear(manager, propostaId, autorId);
      const proposta = await propostas.findOneOrFail({
        where: { id: propostaId, autorId },
        relations: { edital: true, proponentes: true, organizacao: true, documentos: true },
      });
      if (!proposta.titulo.trim() || !proposta.areaTecnologica || !proposta.organizacao) {
        throw new BadRequestException('Preencha os dados obrigatórios antes de submeter.');
      }
      const responsavel = proposta.proponentes.find((p) => p.papel === 'RESPONSAVEL');
      if (!responsavel || responsavel.usuarioId !== autorId) {
        throw new BadRequestException('O autor deve estar cadastrado como responsável.');
      }
      const tipoDocumento =
        proposta.edital.tipo === TipoEdital.ASSOCIADA
          ? TipoDocumento.PROJETO_DE_PESQUISA
          : TipoDocumento.PLANO_DE_NEGOCIOS;
      // PENDENTE: confirmar se o Plano estruturado pode substituir o PDF da #119.
      const anexo = proposta.documentos.find(
        (d) =>
          d.tipo === tipoDocumento &&
          d.nomeArquivo &&
          d.hashSha256 &&
          !d.expurgadoEm &&
          [SituacaoDocumento.RECEBIDO, SituacaoDocumento.VALIDO].includes(d.situacao),
      );
      if (!anexo?.hashSha256) {
        throw new BadRequestException(
          proposta.edital.tipo === TipoEdital.ASSOCIADA
            ? 'Anexe o Projeto de Pesquisa exigido pelo edital.'
            : 'Anexe o Plano de Negócios exigido pelo edital.',
        );
      }

      await this.arquivos.ler(anexo.id, anexo.hashSha256);
      const plano = await manager.getRepository(PlanoProposta).findOneBy({ propostaId });
      if (plano) {
        const versoes = manager.getRepository(VersaoPlano);
        const ultima = await versoes.maximum('numero', { propostaId });
        await versoes.insert({ propostaId, numero: (ultima ?? 0) + 1, conteudo: plano.conteudo });
      }

      const submetidaEm = new Date();
      proposta.status = StatusProposta.SUBMETIDA;
      proposta.submetidaEm = submetidaEm;
      proposta.protocolo = `PEP-${submetidaEm.getUTCFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`;
      const salva = await propostas.save(proposta);
      await this.auditoria.registrar(manager, { ...contexto, atorId: autorId, tipo: 'PROPOSTA_SUBMETIDA', recursoTipo: 'PROPOSTA', recursoId: salva.id, propostaId: salva.id });
      if (plano) await this.auditoria.registrar(manager, { ...contexto, atorId: autorId, tipo: 'PLANO_VERSAO_SUBMETIDA', recursoTipo: 'PLANO', recursoId: salva.id, propostaId: salva.id });
      return salva;
    });

    return {
      id: resultado.id,
      protocolo: resultado.protocolo,
      submetidaEm: resultado.submetidaEm,
      status: resultado.status,
      mensagem: 'Proposta submetida com sucesso.',
    };
  }
}
