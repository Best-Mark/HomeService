import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional, IsString, Length } from 'class-validator';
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
