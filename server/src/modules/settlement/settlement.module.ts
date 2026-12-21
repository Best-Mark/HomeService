import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from '../orders/entities/order.entity';
import { Team } from '../teams/entities/team.entity';
import { UsersModule } from '../users/users.module';
import { WorkersModule } from '../workers/workers.module';
import { Settlement } from './entities/settlement.entity';
import { SettlementController } from './settlement.controller';
import { SettlementService } from './settlement.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Settlement, Order, Team]),
    UsersModule,
    WorkersModule,
  ],
  controllers: [SettlementController],
  providers: [SettlementService],
  exports: [SettlementService],
})
export class SettlementModule {}
