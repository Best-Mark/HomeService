import { Body, Controller, Get, Post, Put, Query, Req, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import multer from 'multer';
import {
  ClaimCertificateDto,
  IdentityOcrDto,
  IdentityPhotoQuery,
  LocationDto,
  NearbyQuery,
  RegisterWorkerDto,
  UpdateWorkerDto,
  VerifyIdentityDto,
  WorkerStatusDto,
} from './dto/worker.dto';
import { WorkersService } from './workers.service';

interface AuthedRequest extends Request {
  user: { id: number };
}

@ApiTags('师傅工作台')
@Controller('workers')
export class WorkersController {
  constructor(private readonly workers: WorkersService) {}

  @Post('register')
  @ApiOperation({ summary: '持证注册（校验证书码并核销）' })
  register(@Req() req: AuthedRequest, @Body() dto: RegisterWorkerDto) {
    return this.workers.register(req.user.id, dto);
  }

  @Get('me')
  @ApiOperation({ summary: '我的师傅档案' })
  me(@Req() req: AuthedRequest) {
    return this.workers.me(req.user.id);
  }

  @Post('certificates/claim')
  @ApiOperation({ summary: '追加技能：用新结业证书码核销并并入档案技能' })
  claim(@Req() req: AuthedRequest, @Body() dto: ClaimCertificateDto) {
    return this.workers.claimCertificate(req.user.id, dto);
  }

  @Post('identity/photos')
  @ApiOperation({ summary: '上传实名证件照（私有目录，只回 token，不公开访问）' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: multer.memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        cb(null, /^image\/(png|jpe?g)$/.test(file.mimetype));
      },
    }),
  )
  uploadIdentityPhoto(
    @Req() req: AuthedRequest,
    @Query() q: IdentityPhotoQuery,
    @UploadedFile() file: { originalname: string; buffer: Buffer; mimetype: string } | undefined,
  ) {
    return this.workers.uploadIdentityPhoto(req.user.id, q.side, file);
  }

  @Post('identity/ocr')
  @ApiOperation({ summary: '证件照 OCR 预填（未配置/失败时明确提示手工填写）' })
  recognizeIdentity(@Req() req: AuthedRequest, @Body() dto: IdentityOcrDto) {
    return this.workers.recognizeIdentity(req.user.id, dto.token, dto.side);
  }

  @Post('identity/verify')
  @ApiOperation({ summary: '个人中心分步实名：确认后提交（身份证唯一性 + 证书姓名校验）' })
  verifyIdentity(@Req() req: AuthedRequest, @Body() dto: VerifyIdentityDto) {
    return this.workers.verifyIdentity(req.user.id, dto);
  }

  @Put('me')
  @ApiOperation({ summary: '更新擅长技能/服务区域' })
  update(@Req() req: AuthedRequest, @Body() dto: UpdateWorkerDto) {
    return this.workers.updateProfile(req.user.id, dto);
  }

  @Put('status')
  @ApiOperation({ summary: '接单中 / 休息中 开关' })
  setStatus(@Req() req: AuthedRequest, @Body() dto: WorkerStatusDto) {
    return this.workers.setStatus(req.user.id, dto.status);
  }

  @Post('location')
  @ApiOperation({ summary: '上报实时位置（轨迹/网格调度）' })
  reportLocation(@Req() req: AuthedRequest, @Body() dto: LocationDto) {
    return this.workers.reportLocation(req.user.id, dto.lat, dto.lng);
  }

  @Get('nearby')
  @ApiOperation({ summary: '附近可接单师傅（地图找人/调度用）' })
  nearby(@Query() q: NearbyQuery) {
    return this.workers.findNearby(q.lat, q.lng, q.radius, q.skill);
  }
}
