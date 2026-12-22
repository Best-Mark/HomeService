import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  ValidateNested,
} from 'class-validator';
import { UserRole } from '../../../common/constants';

export class UpdateProfileDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(1, 32)
  nickname?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  avatar?: string;
}

export class ApplyRoleDto {
  @ApiProperty({ enum: [UserRole.COMPANY, UserRole.INSTITUTION, UserRole.LEADER] })
  @IsEnum(UserRole)
  @IsIn([UserRole.COMPANY, UserRole.INSTITUTION, UserRole.LEADER])
  role: UserRole;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  companyName?: string;
}

export class SetConfigDto {
  @ApiProperty()
  @IsString()
  @Length(1, 64)
  key: string;

  @ApiProperty()
  @IsString()
  value: string;
}

export class ServiceTypeItemDto {
  @ApiProperty()
  @IsString()
  @Length(1, 40)
  key: string;

  @ApiProperty()
  @IsString()
  @Length(1, 40)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(0, 40)
  icon?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(0, 100)
  desc?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @Length(0, 40)
  group?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  sort?: number;
}

export class SaveServiceTypesDto {
  @ApiProperty({ type: [ServiceTypeItemDto] })
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => ServiceTypeItemDto)
  items: ServiceTypeItemDto[];
}
