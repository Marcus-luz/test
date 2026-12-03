import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Perfil } from './entities/perfil.entity';
import { Permissao } from './entities/permissao.entity';
import { Usuario } from './entities/usuario.entity';
import { UsuariosSeedInitializer } from './usuarios-seed.initializer';
import { UsuariosService } from './usuarios.service';
import { UsuariosController } from './usuarios.controller';
import { AuditoriaModule } from '../auditoria/auditoria.module';

@Module({
  imports: [TypeOrmModule.forFeature([Usuario, Perfil, Permissao]), AuditoriaModule],
  controllers: [UsuariosController],
  providers: [UsuariosSeedInitializer, UsuariosService],
  exports: [TypeOrmModule, UsuariosService],
})
export class UsuariosModule {}