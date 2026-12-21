import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { WorkersService } from '../workers/workers.service';
import { TeamsService } from './teams.service';

interface AuthedRequest extends Request {
  user: { id: number };
}

@ApiTags('团队协同')
@Controller('teams')
export class TeamsController {
  constructor(
    private readonly teams: TeamsService,
    private readonly workers: WorkersService,
  ) {}

  @Post('create')
  @ApiOperation({ summary: '领班承接商单并建队' })
  async create(@Req() req: AuthedRequest, @Body() dto: { orderId: number; depositAmount?: number }) {
    const leader = await this.workers.me(req.user.id);
    return this.teams.create(Number(dto.orderId), leader.id, dto.depositAmount);
  }

  @Post(':id/join')
  @ApiOperation({ summary: '队员确认加入' })
  async join(@Req() req: AuthedRequest, @Param('id') id: number) {
    const worker = await this.workers.me(req.user.id);
    return this.teams.join(Number(id), worker.id);
  }

  @Post(':id/lock')
  @ApiOperation({ summary: '平台审核锁定团队' })
  lock(@Param('id') id: number) {
    return this.teams.lock(Number(id));
  }

  @Get(':id')
  @ApiOperation({ summary: '团队详情（含队员、状态、保证金）' })
  detail(@Param('id') id: number) {
    return this.teams.detail(Number(id));
  }
}
