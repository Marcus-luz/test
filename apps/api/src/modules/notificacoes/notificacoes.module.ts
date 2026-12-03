import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Notificacao } from './entities/notificacao.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Notificacao])],
  exports: [TypeOrmModule],
})
export class NotificacoesModule {}
