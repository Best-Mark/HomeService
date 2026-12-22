import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsDateString, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateOrderDto {
  @ApiProperty() @IsString() @IsNotEmpty() serviceType: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiProperty() @Type(() => Number) @IsNumber() @Min(0.01) amount: number;
  @ApiPropertyOptional() @IsOptional() @IsDateString() serviceAt?: string;
  @ApiPropertyOptional() @Type(() => Number) @IsOptional() @IsInt() @Min(1) durationHours?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() address?: string;
  @ApiPropertyOptional() @Type(() => Number) @IsOptional() @IsNumber() latitude?: number;
  @ApiPropertyOptional() @Type(() => Number) @IsOptional() @IsNumber() longitude?: number;
  @ApiPropertyOptional({ description: '智能匹配半径（米）' })
  @Type(() => Number) @IsOptional() @IsInt() @Min(500) matchRadius?: number;
  @ApiPropertyOptional({ description: '需求有效期（小时），不传则用后台 lead_ttl_hours' })
  @Type(() => Number) @IsOptional() @IsInt() @Min(1) @Max(720) validHours?: number;
  @ApiPropertyOptional() @IsOptional() @IsArray() attachments?: string[];
  @ApiPropertyOptional({ description: '指定师傅 workers.id；传了则走指定单，不进抢单大厅' })
  @Type(() => Number) @IsOptional() @IsInt() @Min(1) preferredWorkerId?: number;
}

export class DecideDto {
  @ApiProperty({ enum: ['rematch', 'republish'], description: '继续撮合 / 重新发布（不重新填）' })
  @IsIn(['rematch', 'republish'])
  action: 'rematch' | 'republish';
}

export class DirectDecisionDto {
  @ApiProperty({ enum: ['confirm', 'reject'] })
  @IsIn(['confirm', 'reject'])
  action: 'confirm' | 'reject';
}

export class HallQuery {
  @Type(() => Number) @IsNumber() lat: number;
  @Type(() => Number) @IsNumber() lng: number;
  @IsOptional() @Type(() => Number) @IsNumber() radius?: number;
  @IsOptional() @IsString() skill?: string;
}

export class CheckInDto {
  @Type(() => Number) @IsNumber() lat: number;
  @Type(() => Number) @IsNumber() lng: number;
}
