import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';
import { WorkerServiceStatus } from '../../../common/constants';

export class CreateWorkerServiceDto {
  @IsString()
  @Length(2, 60)
  title: string;

  @IsString()
  @Length(1, 40)
  serviceType: string;

  @IsOptional()
  @IsString()
  @Length(0, 500)
  description?: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(72)
  durationHours?: number;

  @IsOptional()
  @IsString()
  @Length(0, 300)
  coverUrl?: string;
}

export class UpdateWorkerServiceDto extends PartialType(CreateWorkerServiceDto) {}

export class WorkerServiceStatusDto {
  @IsEnum(WorkerServiceStatus)
  status: WorkerServiceStatus;
}

/** C 端公开服务列表筛选：只接受目录类型名与有限条数，防止任意扫库。 */
export class PublicWorkerServicesQueryDto {
  @IsOptional()
  @IsString()
  @Length(1, 40)
  serviceType?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}
