import { SetMetadata } from '@nestjs/common';
import { CodigoPerfil } from '../../modules/usuarios/usuarios.types';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: CodigoPerfil[]) => SetMetadata(ROLES_KEY, roles);
