import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, Length, Matches } from 'class-validator';

export class WxLoginDto {
  @ApiProperty({ description: 'wx.login 获取的 code（一次性，消费后不可重试）' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiPropertyOptional({ description: '小程序来源：wechat / alipay / douyin' })
  @IsOptional()
  @IsString()
  app: string;

  @ApiPropertyOptional({ description: '微信昵称（登录时取作默认值，用户自定义后不再覆盖）' })
  @IsOptional()
  @IsString()
  nickname?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  avatar?: string;
}

export class PhoneLoginDto {
  @ApiProperty()
  @Matches(/^1\d{10}$/, { message: '手机号格式不正确' })
  phone: string;

  @ApiProperty({ description: '短信验证码（开发期见 .env DEV_SMS_CODE）' })
  @Length(4, 8)
  code: string;
}

export class AdminLoginDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  username: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  password: string;
}

export class BindPhoneDto {
  @ApiProperty()
  @Matches(/^1\d{10}$/)
  phone: string;

  @ApiProperty()
  @Length(4, 8)
  code: string;
}
