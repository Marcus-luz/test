import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { CodigoPerfil } from '../../modules/usuarios/usuarios.types';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<CodigoPerfil[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    
    if (!requiredRoles) {
      return true; // Se a rota não tiver o decorator @Roles, permite o acesso
    }
    
    const request = context.switchToHttp().getRequest<{ user?: { activeRole?: CodigoPerfil } }>();
    const { user } = request;
    
    if (!user || !user.activeRole) {
      throw new ForbiddenException('Sessão inválida ou perfil não identificado.');
    }
    
    // Verifica se o papel do utilizador logado está na lista de papéis permitidos
    if (!requiredRoles.includes(user.activeRole)) {
      throw new ForbiddenException('Seu perfil não tem permissão para realizar esta ação.');
    }
    
    return true;
  }
}
