import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Criterio } from './entities/criterio.entity';
import { Edital } from './entities/edital.entity';
import { Etapa } from './entities/etapa.entity';
import { EditaisController } from './editais.controller';
import { EditaisRepository } from './editais.repository';
import { EditaisService } from './editais.service';
import { AuditoriaModule } from '../auditoria/auditoria.module';

@Module({
  imports: [TypeOrmModule.forFeature([Edital, Etapa, Criterio]), AuditoriaModule],
  controllers: [EditaisController],
  providers: [EditaisRepository, EditaisService],
})
export class EditaisModule {}
