import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length } from 'class-validator';

export class UpdateSiteDto {
  @ApiPropertyOptional({ description: 'LOGO URL（/uploads/xxx.png 或绝对地址）' })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  logo?: string;

  @ApiPropertyOptional({ description: '网站标题（SEO title）' })
  @IsOptional()
  @IsString()
  @Length(1, 60)
  title?: string;

  @ApiPropertyOptional({ description: 'SEO 关键词（逗号分隔）' })
  @IsOptional()
  @IsString()
  @Length(0, 255)
  keywords?: string;

  @ApiPropertyOptional({ description: '网站简介（SEO description）' })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  description?: string;

  @ApiPropertyOptional({ description: '品牌标语' })
  @IsOptional()
  @IsString()
  @Length(0, 60)
  slogan?: string;
}
