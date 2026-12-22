import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { CertificateStatus, UserRole } from '../../common/constants';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { TrainingService } from './training.service';

class IssueCertificateDtoInput {
  @IsNumber() institutionId: number;
  @IsString() @IsNotEmpty() traineeName: string;
  @IsString() @IsNotEmpty() traineePhone: string;
  @IsNumber() @Min(0) @Max(100) score: number;
  @IsDateString() issuedAt: string;
  @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) skills: string[];
}

class BatchIssueDtoInput {
  /** 仅管理员可指定机构；机构账号自动使用自身 id，防止冒发。 */
  @IsOptional() @IsNumber() institutionId?: number;
  @IsArray() @ArrayMaxSize(20) @IsString({ each: true }) skills: string[];
  @IsInt() @Min(1) @Max(200) count: number;
  @IsOptional() @IsNumber() @Min(0) @Max(100) score?: number;
  @IsOptional() @IsDateString() issuedAt?: string;
  @IsOptional() @IsString() traineeName?: string;
  @IsOptional() @IsString() traineePhone?: string;
}

class VerifyDto {
  @IsString() @IsNotEmpty() code: string;
  @IsString() @IsNotEmpty() phone: string;
}

class CertificateListQuery {
  @IsOptional() @IsNumber() institutionId?: number;
  @IsOptional() @IsString() batchNo?: string;
  @IsOptional() @IsIn([CertificateStatus.ISSUED, CertificateStatus.VERIFIED, CertificateStatus.REVOKED])
  status?: CertificateStatus;
  @IsOptional() @IsInt() @Min(1) @Max(500) limit?: number;
}

interface AuthedRequest extends Request {
  user: { id: number; roles: UserRole[] };
}

@ApiTags('培训准入')
@Controller('training')
@UseGuards(RolesGuard)
export class TrainingController {
  constructor(private readonly training: TrainingService) {}

  /** 机构/后台：单张实名发证（保留原能力，必须带工种）。 */
  @Post('certificates')
  @Roles(UserRole.INSTITUTION, UserRole.ADMIN)
  @ApiOperation({ summary: '培训机构录入成绩并发证（≥60 分，绑定工种）' })
  issue(@Req() req: AuthedRequest, @Body() dto: IssueCertificateDtoInput) {
    const institutionId = req.user.roles.includes(UserRole.ADMIN) && dto.institutionId
      ? dto.institutionId
      : req.user.id;
    return this.training.issue({ ...dto, institutionId });
  }

  /** 机构/后台：按工种批量生成证书码，供机构分发给结业学员。 */
  @Post('certificates/batch')
  @Roles(UserRole.INSTITUTION, UserRole.ADMIN)
  @ApiOperation({ summary: '按培训工种批量生成结业证书码（1-200 张）' })
  issueBatch(@Req() req: AuthedRequest, @Body() dto: BatchIssueDtoInput) {
    const institutionId = req.user.roles.includes(UserRole.ADMIN) && dto.institutionId
      ? dto.institutionId
      : req.user.id;
    return this.training.issueBatch({ ...dto, institutionId });
  }

  @Public()
  @Post('certificates/verify')
  @ApiOperation({ summary: '注册前校验结业证书码（匿名可用，返回证书认可工种）' })
  verify(@Body() dto: VerifyDto) {
    return this.training.verifyForRegistration(dto.code, dto.phone);
  }

  @Get('certificates/mine')
  @Roles(UserRole.INSTITUTION, UserRole.ADMIN)
  @ApiOperation({ summary: '我所在机构发放的证书列表' })
  mine(@Req() req: AuthedRequest) {
    return this.training.listByInstitution(req.user.id);
  }

  @Get('certificates')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: '运营后台：证书列表（按机构/批次/状态筛选）' })
  list(@Query() query: CertificateListQuery) {
    return this.training.adminList(query);
  }

  @Post('certificates/:id/revoke')
  @Roles(UserRole.INSTITUTION, UserRole.ADMIN)
  @ApiOperation({ summary: '作废未核销证书（机构只能作废本机构发放的）' })
  revoke(@Req() req: AuthedRequest, @Param('id') id: number) {
    const institutionId = req.user.roles.includes(UserRole.ADMIN) ? undefined : req.user.id;
    return this.training.revoke(Number(id), institutionId);
  }
}
