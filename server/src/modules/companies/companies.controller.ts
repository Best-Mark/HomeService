import { Body, Controller, Get, Param, Post, Put, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { IsNumber, IsOptional, IsString } from 'class-validator';
import { CompaniesService } from './companies.service';

interface AuthedRequest extends Request {
  user: { id: number };
}

class CompanyDto {
  @IsString() name: string;
  @IsOptional() @IsString() licenseNo?: string;
  @IsOptional() @IsString() licenseImage?: string;
  @IsOptional() @IsNumber() billingCycle?: number;
}

@ApiTags('企业/B端')
@Controller('companies')
export class CompaniesController {
  constructor(private readonly companies: CompaniesService) {}

  @Post('verify')
  @ApiOperation({ summary: '提交企业实名认证（营业执照）' })
  verify(@Req() req: AuthedRequest, @Body() dto: CompanyDto) {
    return this.companies.createOrUpdate(req.user.id, dto);
  }

  @Get('mine')
  @ApiOperation({ summary: '我的企业档案' })
  mine(@Req() req: AuthedRequest) {
    return this.companies.mine(req.user.id);
  }

  @Get('list')
  @ApiOperation({ summary: '企业列表（运营后台）' })
  list() {
    return this.companies.list();
  }

  @Put(':id/approve')
  @ApiOperation({ summary: '审核企业认证' })
  approve(@Param('id') id: number, @Body() body: { verified: number }) {
    return this.companies.approve(Number(id), body.verified);
  }
}
