import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsDateString, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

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
