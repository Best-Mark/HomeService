import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module';
import { WorkersModule } from '../workers/workers.module';
import { WorkerService } from './entities/worker-service.entity';
import { WorkerServicesController } from './worker-services.controller';
import { WorkerServicesService } from './worker-services.service';

@Module({
  imports: [TypeOrmModule.forFeature([WorkerService]), WorkersModule, UsersModule],
  controllers: [WorkerServicesController],
  providers: [WorkerServicesService],
  exports: [WorkerServicesService],
})
export class WorkerServicesModule {}
