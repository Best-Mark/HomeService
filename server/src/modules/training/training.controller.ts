import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { IsDateString, IsNotEmpty, IsNumber, IsString, Min, Max } from 'class-validator';
import { TrainingService } from './training.service';

class IssueCertificateDtoInput {
  @IsNumber() institutionId: number;
  @IsString() @IsNotEmpty() traineeName: string;
  @IsString() @IsNotEmpty() traineePhone: string;
  @IsNumber() @Min(0) @Max(100) score: number;
  @IsDateString() issuedAt: string;
}

class VerifyDto {
  @IsString() @IsNotEmpty() code: string;
  @IsString() @IsNotEmpty() phone: string;
}

interface AuthedRequest extends Request {
  user: { id: number; roles: string[] };
}

@ApiTags('培训准入')
@Controller('training')
export class TrainingController {
  constructor(private readonly training: TrainingService) {}

  @Post('certificates')
  @ApiOperation({ summary: '培训机构录入成绩并发证（≥60 分）' })
  issue(@Req() req: AuthedRequest, @Body() dto: IssueCertificateDtoInput) {
    return this.training.issue({ ...dto, institutionId: req.user.id });
  }

  @Public()
  @Post('certificates/verify')
  @ApiOperation({ summary: '注册前校验结业证书码（匿名可用）' })
  verify(@Body() dto: VerifyDto) {
    return this.training.verifyForRegistration(dto.code, dto.phone);
  }

  @Get('certificates/mine')
  @ApiOperation({ summary: '我所在机构发放的证书列表' })
  mine(@Req() req: AuthedRequest) {
    return this.training.listByInstitution(req.user.id);
  }
}
