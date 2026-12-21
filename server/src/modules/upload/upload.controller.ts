import { Controller, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import multer from 'multer';
import { extname, join, resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { mkdirSync, writeFileSync } from 'node:fs';

@ApiTags('上传')
@Controller('upload')
export class UploadController {
  constructor(private readonly config: ConfigService) {}

  @Post('image')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: multer.memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        cb(null, /image\/(png|jpe?g|webp|gif)/.test(file.mimetype));
      },
    }),
  )
  @ApiOperation({ summary: '图片上传（本地存储；生产切 OSS/COS）' })
  upload(@UploadedFile() file: { originalname: string; buffer: Buffer; mimetype: string } | undefined) {
    if (!file) return { url: null, error: '仅支持 png/jpg/webp/gif 且 ≤5MB' };

    const configuredDir: unknown = this.config.get('oss.localDir');
    const dir = resolve(typeof configuredDir === 'string' && configuredDir ? configuredDir : './uploads');
    mkdirSync(dir, { recursive: true });

    const ext = extname(file.originalname).toLowerCase() || '.png';
    const filename = `${Date.now()}-${randomBytes(6).toString('hex')}${ext}`;
    writeFileSync(join(dir, filename), file.buffer);

    const configuredBase: unknown = this.config.get('oss.publicBaseUrl');
    const base = typeof configuredBase === 'string' && configuredBase ? configuredBase : '/static';
    return { url: `${base}/${filename}`, filename, size: file.buffer.length };
  }
}
