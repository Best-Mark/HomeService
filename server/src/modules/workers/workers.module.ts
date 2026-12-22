import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TrainingModule } from '../training/training.module';
import { User } from '../users/entities/user.entity';
import { Worker } from './entities/worker.entity';
import { IdentityAssistService } from './identity-assist.service';
import { WorkersController } from './workers.controller';
import { WorkersService } from './workers.service';

@Module({
  imports: [TypeOrmModule.forFeature([Worker, User]), TrainingModule],
  controllers: [WorkersController],
  providers: [WorkersService, IdentityAssistService],
  exports: [WorkersService],
})
export class WorkersModule {}
