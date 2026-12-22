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

  @ApiPropertyOptional({ description: '兼容旧客户端；注册不要求实名，姓名在个人中心确认' })
  @IsOptional()
  @IsString()
  realName?: string;

  @ApiPropertyOptional({ type: [String], description: '兼容旧证书；新证书技能以证书为准，可不传' })
  @IsOptional()
  @IsArray()
  skills?: string[];

  @ApiPropertyOptional({ description: '兼容旧客户端；身份证留到个人中心上传照片后确认' })
  @IsOptional()
  @IsString()
  idCard?: string;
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

  @ApiPropertyOptional({ description: '人像面证件照 token（选传，仅用于留档）' })
  @IsOptional()
  @IsString()
  frontToken?: string;

  @ApiPropertyOptional({ description: '国徽面证件照 token（选传，仅用于留档）' })
  @IsOptional()
  @IsString()
  backToken?: string;
}

export class IdentityPhotoQuery {
  @ApiProperty({ enum: ['front', 'back'], description: 'front=人像面，back=国徽面' })
  @IsIn(['front', 'back'])
  side: 'front' | 'back';
}

export class IdentityOcrDto {
  @ApiProperty({ description: '上传证件照返回的 token' })
  @IsString()
  @IsNotEmpty()
  token: string;

  @ApiProperty({ enum: ['front', 'back'] })
  @IsIn(['front', 'back'])
  side: 'front' | 'back';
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
