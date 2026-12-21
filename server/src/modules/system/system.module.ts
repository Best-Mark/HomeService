import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module';
import { SystemLog } from './entities/system-log.entity';
import { SelfHealService } from './self-heal.service';
import { SystemController } from './system.controller';
import { UpdateService } from './update.service';

@Module({
  imports: [TypeOrmModule.forFeature([SystemLog]), UsersModule],
  controllers: [SystemController],
  providers: [SelfHealService, UpdateService],
  exports: [SelfHealService, UpdateService],
})
export class SystemModule {}
