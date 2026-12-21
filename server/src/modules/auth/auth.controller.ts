import { Body, Controller, Get, HttpCode, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { AuthService } from './auth.service';
import {
  AdminLoginDto,
  BindPhoneDto,
  PhoneLoginDto,
  WxLoginDto,
} from './dto/auth.dto';

interface AuthedRequest extends Request {
  user: { id: number };
}

@ApiTags('认证')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('wx/login')
  @HttpCode(200)
  @ApiOperation({ summary: '微信小程序登录（code 一次性）' })
  wxLogin(@Body() dto: WxLoginDto) {
    return this.auth.wxLogin(dto.code, dto.app, dto.nickname, dto.avatar);
  }

  @Public()
  @Post('phone/login')
  @HttpCode(200)
  @ApiOperation({ summary: '手机号验证码登录' })
  phoneLogin(@Body() dto: PhoneLoginDto) {
    return this.auth.phoneLogin(dto.phone, dto.code);
  }

  @Public()
  @Post('admin/login')
  @HttpCode(200)
  @ApiOperation({ summary: '运营后台登录' })
  adminLogin(@Body() dto: AdminLoginDto) {
    return this.auth.adminLogin(dto.username, dto.password);
  }

  @Post('bind-phone')
  @HttpCode(200)
  @ApiOperation({ summary: '绑定手机号' })
  bindPhone(@Req() req: AuthedRequest, @Body() dto: BindPhoneDto) {
    return this.auth.bindPhone(req.user.id, dto.phone, dto.code);
  }

  @Get('me')
  @ApiOperation({ summary: '当前登录用户' })
  me(@Req() req: AuthedRequest) {
    return { userId: req.user.id };
  }
}
