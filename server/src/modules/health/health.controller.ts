import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('健康检查')
@Controller('health')
export class HealthController {
  @Public()
  @Get()
  @ApiOperation({ summary: '存活探针（不带 api 前缀）' })
  health() {
    return {
      status: 'ok',
      uptime: Math.floor(process.uptime()),
      timestamp: Date.now(),
    };
  }
}
