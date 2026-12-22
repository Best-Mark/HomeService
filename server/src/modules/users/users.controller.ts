import { Body, Controller, Get, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { UserRole } from '../../common/constants';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ApplyRoleDto, SaveServiceTypesDto, SetConfigDto, UpdateProfileDto } from './dto/user.dto';
import { UsersService } from './users.service';

interface AuthedRequest extends Request {
  user: { id: number };
}

@ApiTags('用户/配置')
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: '我的账户资料（users 层，与师傅档案分离）' })
  me(@Req() req: AuthedRequest) {
    return this.users.me(req.user.id);
  }

  @Put('me')
  @ApiOperation({ summary: '更新账户昵称/头像（users 层）' })
  update(@Req() req: AuthedRequest, @Body() dto: UpdateProfileDto) {
    return this.users.updateProfile(req.user.id, dto);
  }

  @Post('apply-role')
  @ApiOperation({ summary: '申请企业/机构/领班角色（待运营审核）' })
  applyRole(@Req() req: AuthedRequest, @Body() dto: ApplyRoleDto) {
    return this.users.applyRole(req.user.id, dto.role, dto);
  }

  @Public()
  @Get('meta')
  @ApiOperation({ summary: '枚举字典（前端状态值唯一真相源）' })
  meta() {
    return this.users.meta();
  }

  @Get('config/:key')
  @ApiOperation({ summary: '读取业务配置（后台）' })
  getConfig(@Param('key') key: string) {
    return this.users.getConfig(key);
  }

  @Put('config')
  @ApiOperation({ summary: '写入业务配置（后台）' })
  setConfig(@Body() dto: SetConfigDto) {
    return this.users.setConfig(dto.key, dto.value);
  }

  @Get('institutions')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: '后台：培训机构账号列表（批量发证用）' })
  institutions() {
    return this.users.institutions();
  }

  @Get('service-types')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: '后台：服务分类全量列表（含停用项）' })
  serviceTypes() {
    return this.users.managedServiceTypes();
  }

  @Put('service-types')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: '后台：保存服务分类（启停/排序/增删改）' })
  saveServiceTypes(@Body() dto: SaveServiceTypesDto) {
    return this.users.saveManagedServiceTypes(dto.items);
  }
}
