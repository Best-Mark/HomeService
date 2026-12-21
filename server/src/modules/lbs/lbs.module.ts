import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { LbsController } from './lbs.controller';
import { LbsService } from './lbs.service';

@Module({
  imports: [UsersModule],
  controllers: [LbsController],
  providers: [LbsService],
  exports: [LbsService],
})
export class LbsModule {}
