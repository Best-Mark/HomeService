import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import configuration from './config/configuration';
import { validateEnv } from './config/env.validation';
import { DatabaseModule } from './database/database.module';
import { BootstrapService } from './database/bootstrap.service';
import { HealthModule } from './modules/health/health.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { TrainingModule } from './modules/training/training.module';
import { WorkersModule } from './modules/workers/workers.module';
import { OrdersModule } from './modules/orders/orders.module';
import { CompaniesModule } from './modules/companies/companies.module';
import { TeamsModule } from './modules/teams/teams.module';
import { SettlementModule } from './modules/settlement/settlement.module';
import { PaymentModule } from './modules/payment/payment.module';
import { LbsModule } from './modules/lbs/lbs.module';
import { UploadModule } from './modules/upload/upload.module';
import { SystemModule } from './modules/system/system.module';
import { WorkerServicesModule } from './modules/worker-services/worker-services.module';
import { WithdrawalsModule } from './modules/withdrawals/withdrawals.module';
import { WorkerConsoleModule } from './modules/worker-console/worker-console.module';
import { ReviewsModule } from './modules/reviews/reviews.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: ['.env.local', '.env', '../.env'],
      load: [configuration],
      validate: validateEnv,
    }),
    ScheduleModule.forRoot(),
    DatabaseModule,
    HealthModule,
    AuthModule,
    UsersModule,
    TrainingModule,
    WorkersModule,
    OrdersModule,
    CompaniesModule,
    TeamsModule,
    SettlementModule,
    PaymentModule,
    LbsModule,
    UploadModule,
    SystemModule,
    WorkerServicesModule,
    WithdrawalsModule,
    WorkerConsoleModule,
    ReviewsModule,
  ],
  providers: [BootstrapService],
})
export class AppModule {}
