import type { Request } from 'express';
import type { CodigoPerfil } from '../usuarios/usuarios.types';
export type ContextoAuditoria = { atorId: string | null; atorPerfil: string | null; enderecoIp?: string | null; agenteUsuario?: string | null; origem?: string | null };
export type RequestAuditoria = Request & { user?: { id?: string; activeRole?: CodigoPerfil } };
export function contextoAuditoria(req: RequestAuditoria): ContextoAuditoria {
  return { atorId: req.user?.id ?? null, atorPerfil: req.user?.activeRole ?? null, enderecoIp: req.ip || null,
    agenteUsuario: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null,
    origem: req.originalUrl || req.url || null };
}
