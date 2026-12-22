import { Body, Controller, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { UserRole, WithdrawalStatus } from '../../common/constants';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import {
  ApplyWithdrawalDto,
  BindWithdrawalAccountDto,
  WithdrawalDecisionDto,
} from './dto/withdrawal.dto';
import { WithdrawalsService } from './withdrawals.service';

interface AuthedRequest extends Request {
  user: { id: number; roles: UserRole[] };
}

@ApiTags('师傅提现')
@Controller('withdrawals')
@UseGuards(RolesGuard)
@Roles(UserRole.WORKER)
export class WithdrawalsController {
  constructor(private readonly withdrawals: WithdrawalsService) {}

  @Get('wallet')
  @ApiOperation({ summary: '我的钱包概览' })
  wallet(@Req() req: AuthedRequest) {
    return this.withdrawals.wallet(req.user.id);
  }

  @Get('account')
  @ApiOperation({ summary: '我的收款账户（脱敏）' })
  account(@Req() req: AuthedRequest) {
    return this.withdrawals.account(req.user.id);
  }

  @Put('account')
  @ApiOperation({ summary: '绑定/更新收款账户' })
  bind(@Req() req: AuthedRequest, @Body() dto: BindWithdrawalAccountDto) {
    return this.withdrawals.bindAccount(req.user.id, dto);
  }

  @Post('apply')
  @ApiOperation({ summary: '申请提现（待审核，非真实打款）' })
  apply(@Req() req: AuthedRequest, @Body() dto: ApplyWithdrawalDto) {
    return this.withdrawals.apply(req.user.id, dto);
  }

  @Get('mine')
  @ApiOperation({ summary: '我的提现记录' })
  mine(@Req() req: AuthedRequest) {
    return this.withdrawals.mine(req.user.id);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: '取消待审核提现' })
  cancel(@Req() req: AuthedRequest, @Param('id') id: number) {
    return this.withdrawals.cancel(req.user.id, Number(id));
  }
}

@ApiTags('后台提现审核')
@Controller('admin/withdrawals')
@UseGuards(RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminWithdrawalsController {
  constructor(private readonly withdrawals: WithdrawalsService) {}

  @Get()
  @ApiOperation({ summary: '提现申请列表' })
  list(@Query('status') status?: string) {
    return this.withdrawals.adminList(
      status === undefined || status === '' ? undefined : Number(status),
    );
  }

  @Get(':id')
  @ApiOperation({ summary: '提现详情（管理员可见完整账户）' })
  detail(@Param('id') id: number) {
    return this.withdrawals.adminDetail(Number(id));
  }

  @Post(':id/approve')
  @ApiOperation({ summary: '审核通过' })
  approve(@Param('id') id: number, @Body() dto: WithdrawalDecisionDto) {
    return this.withdrawals.decide(Number(id), WithdrawalStatus.PAID, dto.remark);
  }

  @Post(':id/reject')
  @ApiOperation({ summary: '驳回并释放额度' })
  reject(@Param('id') id: number, @Body() dto: WithdrawalDecisionDto) {
    return this.withdrawals.decide(Number(id), WithdrawalStatus.REJECTED, dto.remark);
  }
}
