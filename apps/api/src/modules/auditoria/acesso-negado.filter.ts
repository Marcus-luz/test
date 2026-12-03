import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { EventosSegurancaService } from './eventos-seguranca.service';
import { ResultadoEventoSeguranca } from './entities/evento-seguranca.entity';

@Catch(HttpException)
export class AcessoNegadoFilter implements ExceptionFilter {
  constructor(private readonly eventos: EventosSegurancaService) {}
  async catch(exception: HttpException, host: ArgumentsHost): Promise<void> {
    const http = host.switchToHttp();
    const req = http.getRequest<Request & { user?: { id?: string } }>();
    const res = http.getResponse<Response>();
    const status = exception.getStatus();
    if (status === 403) await this.eventos.registrar({
      tipo: 'ACESSO_NEGADO', resultado: ResultadoEventoSeguranca.BLOQUEADO,
      usuarioId: req.user?.id ?? null, enderecoIp: req.ip ?? null,
      agenteUsuario: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null,
    });
    const payload = exception.getResponse();
    res.status(status).json(typeof payload === 'string' ? { statusCode: status, message: payload } : payload);
  }
}
