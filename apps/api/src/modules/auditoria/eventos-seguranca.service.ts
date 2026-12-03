import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Request } from 'express';
import { Repository } from 'typeorm';
import {
  EventoSeguranca,
  ResultadoEventoSeguranca,
} from './entities/evento-seguranca.entity';

export type RegistrarEventoSegurancaInput = {
  tipo: string;
  resultado: ResultadoEventoSeguranca;
  usuarioId?: string | null;
  enderecoIp?: string | null;
  agenteUsuario?: string | null;
};

@Injectable()
export class EventosSegurancaService {
  private readonly logger = new Logger(EventosSegurancaService.name);

  constructor(
    @InjectRepository(EventoSeguranca)
    private readonly repo: Repository<EventoSeguranca>,
  ) {}

  async registrar(input: RegistrarEventoSegurancaInput): Promise<void> {
    try {
      const evento = this.repo.create({
        tipo: input.tipo,
        resultado: input.resultado,
        usuarioId: input.usuarioId ?? null,
        enderecoIp: input.enderecoIp ?? null,
        agenteUsuario: input.agenteUsuario?.slice(0, 512) ?? null,
      });
      await this.repo.save(evento);
    } catch (err) {
      this.logger.error(
        `Falha ao registrar evento de segurança (${input.tipo})`,
        err instanceof Error ? err.stack : String(err),
      );
    }
  }

  static extrairMetadadosRequest(req?: Request): {
    enderecoIp: string | null;
    agenteUsuario: string | null;
  } {
    if (!req) {
      return { enderecoIp: null, agenteUsuario: null };
    }
    const forwarded = req.headers['x-forwarded-for'];
    const rawIp = Array.isArray(forwarded)
      ? forwarded[0]
      : typeof forwarded === 'string'
        ? forwarded.split(',')[0]?.trim()
        : req.ip;

    const userAgentHeader = req.headers['user-agent'];
    const agenteUsuario = typeof userAgentHeader === 'string' ? userAgentHeader : null;

    return {
      enderecoIp: rawIp || null,
      agenteUsuario,
    };
  }
}