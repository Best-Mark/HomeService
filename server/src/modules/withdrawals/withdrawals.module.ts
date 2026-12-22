import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from '../orders/entities/order.entity';
import { Settlement } from '../settlement/entities/settlement.entity';
import { UsersModule } from '../users/users.module';
import { WorkersModule } from '../workers/workers.module';
import { WithdrawalAccount } from './entities/withdrawal-account.entity';
import { Withdrawal } from './entities/withdrawal.entity';
import {
  AdminWithdrawalsController,
  WithdrawalsController,
} from './withdrawals.controller';
import { WithdrawalsService } from './withdrawals.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Withdrawal, WithdrawalAccount, Settlement, Order]),
    UsersModule,
    WorkersModule,
  ],
  controllers: [WithdrawalsController, AdminWithdrawalsController],
  providers: [WithdrawalsService],
  exports: [WithdrawalsService],
})
export class WithdrawalsModule {}
