import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { Proposta } from '../propostas/entities/proposta.entity';
import { Documento } from '../propostas/entities/documento.entity';
import { Organizacao } from '../propostas/entities/organizacao.entity';
import { PlanoProposta } from '../propostas/entities/plano-proposta.entity';
import { VersaoPlano } from '../propostas/entities/versao-plano.entity';
import { StatusProposta, SituacaoDocumento } from '../propostas/propostas.types';
import { TipoDocumento } from '../propostas/propostas.types';
import { EditalDocumento } from '../editais/entities/documento-exigido.entity';
import { EventoAuditoria } from '../auditoria/entities/evento-auditoria.entity';
import { AuditoriaService } from '../auditoria/auditoria.service';
import { ContextoAuditoria } from '../auditoria/auditoria-request';
import { Notificacao } from '../notificacoes/entities/notificacao.entity';
import { Triagem, StatusTriagem } from './entities/triagem.entity';
import { Ajuste, StatusAjuste } from './entities/ajuste.entity';
import { ChecklistTriagemDto, DecisaoTriagemDto, DocumentoFisicoDto, DocumentoTriagemDto, PaginacaoTriagemDto } from './dto/triagem.dto';

@Injectable()
export class TriagemService {
  constructor(private readonly dataSource: DataSource, private readonly auditoria: AuditoriaService) {}

  async fila(query: PaginacaoTriagemDto) {
    const page = query.page || 1; const limit = Math.min(query.limit || 20, 100);
    const qb = this.dataSource.getRepository(Proposta).createQueryBuilder('p')
      .innerJoin('p.edital', 'e').innerJoin('p.autor', 'u')
      .leftJoin(Ajuste, 'a', 'a."propostaId" = p.id AND a.status = :pendente', { pendente: StatusAjuste.PENDENTE })
      .where('p.status = :status', { status: StatusProposta.SUBMETIDA });
    if (query.editalId) qb.andWhere('p."editalId" = :editalId', { editalId: query.editalId });
    const [items, total] = await qb.select([
      'p.id AS "id"', 'p.protocolo AS "protocolo"', 'p."editalId" AS "editalId"',
      'e.codigo AS "editalCodigo"', 'p.titulo AS "titulo"', 'u.nome AS "responsavel"',
      'p."submetidaEm" AS "submetidaEm"', 'bool_or(a.id IS NOT NULL) AS "ajusteAberto"',
    ]).groupBy('p.id, e.codigo, u.nome').orderBy('p."submetidaEm"', 'ASC')
      .skip((page - 1) * limit).take(limit).getRawMany().then(async (rows) => [rows, await qb.getCount()] as const);
    return { items, page, limit, total };
  }

  async detalhes(id: string) {
    const p = await this.dataSource.getRepository(Proposta).findOne({ where: { id }, relations: { edital: true, proponentes: true, organizacao: true, documentos: true } });
    if (!p) throw new NotFoundException('Proposta não encontrada.');
    const [plano, triagem, ajustes] = await Promise.all([
      this.dataSource.getRepository(PlanoProposta).findOneBy({ propostaId: id }),
      this.dataSource.getRepository(Triagem).findOneBy({ propostaId: id }),
      this.dataSource.getRepository(Ajuste).find({ where: { propostaId: id }, order: { criadoEm: 'ASC' } }),
    ]);
    const eventos = await this.dataSource.getRepository(EventoAuditoria).find({ where: { propostaId: id }, order: { ocorridoEm: 'ASC' } });
    const exigidos = await this.dataSource.getRepository(EditalDocumento).find({ where: { editalId: p.editalId, etapa: 'SUBMISSAO' } });
    return { id: p.id, protocolo: p.protocolo, edital: { id: p.edital.id, codigo: p.edital.codigo, titulo: p.edital.titulo }, titulo: p.titulo, resumo: p.resumo, status: p.status, submetidaEm: p.submetidaEm, organizacao: p.organizacao, equipe: p.proponentes, plano: plano?.conteudo ?? null, documentos: p.documentos, documentosExigidos: exigidos.map((r) => ({ ...r, recebido: p.documentos.some((d) => d.descricao === r.descricao && d.situacao !== SituacaoDocumento.PENDENTE) })), cnpjInformado: !!(await this.dataSource.getRepository(Organizacao).findOneBy({ propostaId: id }))?.cnpj, triagem, ajustes, historico: eventos.map(({ id: eventoId, tipo, ocorridoEm }) => ({ id: eventoId, tipo, ocorridoEm })) };
  }

  async registrarDocumentoFisico(propostaId: string, gestorId: string, dto: DocumentoFisicoDto, contexto: ContextoAuditoria) {
    return this.dataSource.transaction(async (m) => {
      await this.bloquearSubmetida(m, propostaId);
      const documento = await m.getRepository(Documento).save({ propostaId, tipo: TipoDocumento.OUTRO, descricao: dto.descricao.trim(), situacao: SituacaoDocumento.RECEBIDO, recebidoEm: new Date(), observacao: dto.observacao?.trim() || null, nomeArquivo: null, tipoMime: null, tamanhoBytes: null, hashSha256: null, expurgadoEm: null });
      await this.auditoria.registrar(m, { ...contexto, atorId: gestorId, tipo: 'DOCUMENTO_RECEBIDO_FISICAMENTE', recursoTipo: 'DOCUMENTO', recursoId: documento.id, propostaId });
      return { id: documento.id, descricao: documento.descricao, situacao: documento.situacao, recebidoEm: documento.recebidoEm };
    });
  }

  async atualizarDocumento(propostaId: string, documentoId: string, gestorId: string, dto: DocumentoTriagemDto, contexto: ContextoAuditoria) {
    if (dto.situacao === SituacaoDocumento.INVALIDO && !dto.observacao?.trim()) throw new BadRequestException('Informe a justificativa do documento inválido.');
    return this.dataSource.transaction(async (m) => {
      await this.bloquearSubmetida(m, propostaId);
      const d = await m.getRepository(Documento).findOneBy({ id: documentoId, propostaId });
      if (!d) throw new NotFoundException('Documento não encontrado nesta proposta.');
      d.situacao = dto.situacao; d.observacao = dto.observacao?.trim() || null;
      if (d.situacao !== SituacaoDocumento.PENDENTE && !d.recebidoEm) d.recebidoEm = new Date();
      await m.getRepository(Documento).save(d);
      await this.auditoria.registrar(m, { ...contexto, atorId: gestorId, tipo: 'DOCUMENTO_CONFERIDO', recursoTipo: 'DOCUMENTO', recursoId: d.id, propostaId });
      return { id: d.id, situacao: d.situacao, observacao: d.observacao };
    });
  }

  async checklist(propostaId: string, gestorId: string, dto: ChecklistTriagemDto, contexto: ContextoAuditoria) {
    return this.dataSource.transaction(async (m) => {
      await this.bloquearSubmetida(m, propostaId);
      const repo = m.getRepository(Triagem); let t = await repo.findOneBy({ propostaId });
      t = repo.create({ ...t, propostaId, avaliadorId: gestorId, baseTecnologica: dto.baseTecnologica.trim(), impactoAmbiental: dto.impactoAmbiental, status: t?.status ?? StatusTriagem.PENDENTE });
      await repo.save(t);
      await this.auditoria.registrar(m, { ...contexto, atorId: gestorId, tipo: 'TRIAGEM_CHECKLIST_ATUALIZADO', recursoTipo: 'TRIAGEM', recursoId: t.id, propostaId });
      return { baseTecnologica: t.baseTecnologica, impactoAmbiental: t.impactoAmbiental, status: t.status };
    });
  }

  async decidir(id: string, gestorId: string, dto: DecisaoTriagemDto, contexto: ContextoAuditoria) {
    return this.dataSource.transaction(async (m) => {
      const p = await this.bloquearSubmetida(m, id);
      const tr = m.getRepository(Triagem); const t = await tr.findOneBy({ propostaId: id });
      if (!t) throw new ConflictException('Preencha o checklist antes de decidir.');
      const aberto = await m.getRepository(Ajuste).findOneBy({ propostaId: id, status: StatusAjuste.PENDENTE });
      if (aberto) throw new ConflictException('A proposta possui ajuste pendente.');
      const justificativa = dto.justificativa?.trim();
      if (dto.decisao === 'REPROVAR' && !justificativa) throw new BadRequestException('Informe a justificativa da reprovação.');
      if (dto.decisao === 'AJUSTE' && (!justificativa || !dto.prazo)) throw new BadRequestException('Informe a pendência e o prazo para ajuste.');
      if (dto.prazo && new Date(dto.prazo).getTime() <= Date.now()) throw new BadRequestException('O prazo para ajuste deve estar no futuro.');
      if (dto.decisao === 'APROVAR') { p.status = StatusProposta.EM_AVALIACAO; t.status = StatusTriagem.APROVADA; t.parecer = justificativa ?? null; }
      if (dto.decisao === 'REPROVAR') { p.status = StatusProposta.REPROVADA; t.status = StatusTriagem.REPROVADA; t.parecer = justificativa!; }
      if (dto.decisao === 'AJUSTE') { p.status = StatusProposta.AJUSTE_SOLICITADO; t.status = StatusTriagem.PENDENTE; t.parecer = null; }
      await m.getRepository(Proposta).save(p); await tr.save(t);
      if (dto.decisao === 'AJUSTE') await m.getRepository(Ajuste).save({ propostaId: id, descricaoPendencia: justificativa!, feedback: justificativa!, prazo: new Date(dto.prazo!), status: StatusAjuste.PENDENTE });
      const evento = await this.auditoria.registrar(m, { ...contexto, atorId: gestorId, tipo: dto.decisao === 'AJUSTE' ? 'AJUSTE_SOLICITADO' : 'TRIAGEM_DECIDIDA', recursoTipo: 'PROPOSTA', recursoId: id, propostaId: id });
      await m.getRepository(Notificacao).save({ eventoAuditoriaId: evento.id, destinatarioId: p.autorId, statusAnterior: dto.decisao === 'AJUSTE' ? null : StatusProposta.SUBMETIDA, statusNovo: p.status });
      return { id, status: p.status, decisao: dto.decisao, mensagem: 'Decisão registrada.' };
    });
  }

  async reenviar(id: string, autorId: string, contexto: ContextoAuditoria) {
    const resultado = await this.dataSource.transaction(async (m) => {
      const p = await m.getRepository(Proposta).findOne({ where: { id, autorId }, lock: { mode: 'pessimistic_write' } });
      if (!p) { const existe = await m.getRepository(Proposta).exist({ where: { id } }); if (existe) throw new ForbiddenException('A proposta pertence a outro usuário.'); throw new NotFoundException('Proposta não encontrada.'); }
      if (p.status !== StatusProposta.AJUSTE_SOLICITADO) throw new ConflictException('A proposta não está aguardando ajustes.');
      const aRepo = m.getRepository(Ajuste); const a = await aRepo.findOne({ where: { propostaId: id, status: StatusAjuste.PENDENTE }, lock: { mode: 'pessimistic_write' } });
      if (!a) throw new ConflictException('Não há ajuste pendente.');
      if (new Date(a.prazo) < new Date()) {
        a.status = StatusAjuste.VENCIDO; await aRepo.save(a);
        const evento = await this.auditoria.registrar(m, { ...contexto, atorId: autorId, tipo: 'AJUSTE_PRAZO_VENCIDO', recursoTipo: 'AJUSTE', recursoId: a.id, propostaId: id });
        await m.getRepository(Notificacao).save({ eventoAuditoriaId: evento.id, destinatarioId: autorId, statusAnterior: null, statusNovo: p.status });
        return { id, protocolo: p.protocolo, status: p.status, vencido: true as const };
      }
      const plano = await m.getRepository(PlanoProposta).findOneBy({ propostaId: id });
      if (plano) { const vr = m.getRepository(VersaoPlano); const ultima = await vr.maximum('numero', { propostaId: id }); await vr.insert({ propostaId: id, numero: (ultima ?? 0) + 1, conteudo: plano.conteudo }); }
      a.status = StatusAjuste.CORRIGIDO; await aRepo.save(a); p.status = StatusProposta.SUBMETIDA; await m.getRepository(Proposta).save(p);
      const evento = await this.auditoria.registrar(m, { ...contexto, atorId: autorId, tipo: 'AJUSTE_REENVIADO', recursoTipo: 'PROPOSTA', recursoId: id, propostaId: id });
      await m.getRepository(Notificacao).save({ eventoAuditoriaId: evento.id, destinatarioId: autorId, statusAnterior: StatusProposta.AJUSTE_SOLICITADO, statusNovo: StatusProposta.SUBMETIDA });
      return { id, protocolo: p.protocolo, status: p.status, mensagem: 'Proposta corrigida e devolvida à fila.' };
    });
    if ('vencido' in resultado) throw new ConflictException('O prazo para correção terminou. A proposta aguarda orientação do Gestor.');
    return resultado;
  }

  async acompanhamento(id: string, autorId: string) {
    const p = await this.dataSource.getRepository(Proposta).findOne({ where: { id, autorId } });
    if (!p) { const existe = await this.dataSource.getRepository(Proposta).exist({ where: { id } }); if (existe) throw new ForbiddenException('A proposta pertence a outro usuário.'); throw new NotFoundException('Proposta não encontrada.'); }
    const [ajustes, eventos] = await Promise.all([
      this.dataSource.getRepository(Ajuste).find({ where: { propostaId: id }, order: { criadoEm: 'ASC' } }),
      this.dataSource.getRepository(EventoAuditoria).find({ where: { propostaId: id }, order: { ocorridoEm: 'ASC' } }),
    ]);
    const timeline = eventos.map((e) => ({ id: e.id, tipo: e.tipo, ocorridoEm: e.ocorridoEm, feedback: null as string | null }));
    for (const a of ajustes) { const e = timeline.find((x) => x.tipo === 'AJUSTE_SOLICITADO' && x.ocorridoEm.getTime() >= a.criadoEm.getTime()); if (e) e.feedback = a.feedback; }
    return { id: p.id, protocolo: p.protocolo, status: p.status, pendencias: ajustes.filter((a) => a.status === StatusAjuste.PENDENTE).map((a) => ({ descricao: a.descricaoPendencia, prazo: a.prazo })), feedback: ajustes.filter((a) => a.feedback).map((a) => ({ texto: a.feedback, criadoEm: a.criadoEm, status: a.status })), linhaDoTempo: timeline };
  }

  async notificacoes(usuarioId: string) {
    const rows = await this.dataSource.getRepository(Notificacao).find({ where: { destinatarioId: usuarioId }, relations: { eventoAuditoria: true }, order: { criadaEm: 'DESC' } });
    return rows.map((n) => ({ id: n.id, statusAnterior: n.statusAnterior, statusNovo: n.statusNovo, statusEnvio: n.statusEnvio, criadaEm: n.criadaEm, evento: { id: n.eventoAuditoriaId, tipo: n.eventoAuditoria.tipo, propostaId: n.eventoAuditoria.propostaId } }));
  }

  private async bloquearSubmetida(m: EntityManager, id: string) {
    const p = await m.getRepository(Proposta).findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
    if (!p) throw new NotFoundException('Proposta não encontrada.');
    if (p.status !== StatusProposta.SUBMETIDA) throw new ConflictException('Somente propostas submetidas podem ser triadas.');
    return p;
  }
}
