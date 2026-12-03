import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Homologacao } from './entities/homologacao.entity';
import { Indicador } from './entities/indicador.entity';
import { Recurso } from './entities/recurso.entity';
import { Resultado } from './entities/resultado.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Indicador, Resultado, Recurso, Homologacao])],
  exports: [TypeOrmModule],
})
export class ResultadosModule {}
