import { Module } from '@nestjs/common';
import { OrdersModule } from '../orders/orders.module';
import { SettlementModule } from '../settlement/settlement.module';
import { WithdrawalsModule } from '../withdrawals/withdrawals.module';
import { WorkerServicesModule } from '../worker-services/worker-services.module';
import { WorkersModule } from '../workers/workers.module';
import { WorkerConsoleController } from './worker-console.controller';

/** 师傅独立端聚合层：只组合既有能力，不重复实现业务规则。 */
@Module({
  imports: [
    WorkersModule,
    OrdersModule,
    SettlementModule,
    WithdrawalsModule,
    WorkerServicesModule,
  ],
  controllers: [WorkerConsoleController],
})
export class WorkerConsoleModule {}
