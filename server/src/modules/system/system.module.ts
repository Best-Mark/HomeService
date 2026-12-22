import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrdersModule } from '../orders/orders.module';
import { SettlementModule } from '../settlement/settlement.module';
import { UsersModule } from '../users/users.module';
import { SystemLog } from './entities/system-log.entity';
import { SelfHealService } from './self-heal.service';
import { SiteController } from './site.controller';
import { SiteService } from './site.service';
import { SystemController } from './system.controller';
import { UpdateService } from './update.service';

@Module({
  imports: [TypeOrmModule.forFeature([SystemLog]), UsersModule, OrdersModule, SettlementModule],
  controllers: [SystemController, SiteController],
  providers: [SelfHealService, UpdateService, SiteService],
  exports: [SelfHealService, UpdateService, SiteService],
})
export class SystemModule {}
