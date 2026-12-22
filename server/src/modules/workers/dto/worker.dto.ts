import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsEnum, IsIn, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { WorkerStatus } from '../../../common/constants';

export class RegisterWorkerDto {
  @ApiProperty({ description: '唯一结业证书码 HT-XXXX-XXXX-XXXX' })
  @IsString()
  @IsNotEmpty()
  certificateCode: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({ description: '真实姓名（与身份证一致，实名必填）' })
  @IsString()
  @IsNotEmpty()
  realName: string;

  @ApiPropertyOptional({ type: [String], description: '兼容旧证书；新证书技能以证书为准，可不传' })
  @IsOptional()
  @IsArray()
  skills?: string[];

  @ApiProperty({ description: '18 位身份证号，服务端加密存储，仅回传脱敏号' })
  @IsString()
  @IsNotEmpty()
  idCard: string;
}

export class VerifyIdentityDto {
  @ApiProperty({ description: '真实姓名（与身份证一致）' })
  @IsString()
  @IsNotEmpty()
  realName: string;

  @ApiProperty({ description: '18 位身份证号' })
  @IsString()
  @IsNotEmpty()
  idCard: string;
}

export class ClaimCertificateDto {
  @ApiProperty({ description: '追加授权的新结业证书码' })
  @IsString()
  @IsNotEmpty()
  certificateCode: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  phone: string;
}

export class UpdateWorkerDto {
  @IsOptional() @IsString() realName?: string;
  @IsOptional() @IsArray() skills?: string[];
  @IsOptional() @IsArray() serviceGrids?: string[];
}

export class WorkerStatusDto {
  @ApiProperty({ enum: [WorkerStatus.ONLINE, WorkerStatus.RESTING] })
  @IsIn([WorkerStatus.ONLINE, WorkerStatus.RESTING])
  status: WorkerStatus;
}

export class LocationDto {
  @Type(() => Number) @IsNumber() lat: number;
  @Type(() => Number) @IsNumber() lng: number;
}

export class NearbyQuery {
  @Type(() => Number) @IsNumber() lat: number;
  @Type(() => Number) @IsNumber() lng: number;
  @IsOptional() @Type(() => Number) @IsNumber() radius?: number;
  @IsOptional() @IsString() skill?: string;
}
