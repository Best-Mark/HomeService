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

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  realName?: string;

  @ApiPropertyOptional({ type: [String], description: '兼容旧证书；新证书技能以证书为准，可不传' })
  @IsOptional()
  @IsArray()
  skills?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  idCardEncrypted?: string;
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
