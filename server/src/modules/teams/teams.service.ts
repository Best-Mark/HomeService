import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BizException, BizCode } from '../../common/responses/biz.exception';
import { Team } from './entities/team.entity';

@Injectable()
export class TeamsService {
  constructor(@InjectRepository(Team) private readonly teams: Repository<Team>) {}

  /** 领班承接商单并建队；满员后提交平台审核锁定。 */
  async create(orderId: number, leaderWorkerId: number, depositAmount = 0) {
    const existing = await this.teams.findOne({ where: { orderId } });
    if (existing) throw new BizException('该商单已有团队', BizCode.FORBIDDEN);
    const team = this.teams.create({
      orderId,
      leaderWorkerId,
      memberWorkerIds: [],
      status: 0,
      depositAmount: depositAmount.toFixed(2),
    });
    await this.teams.save(team);
    return team;
  }

  /** 队员确认加入：去重、满员校验由订单所需人数在业务层控制。 */
  async join(teamId: number, workerId: number) {
    const team = await this.teams.findOne({ where: { id: teamId } });
    if (!team) throw new BizException('团队不存在', BizCode.NOT_FOUND);
    if (team.status !== 0) throw new BizException('团队已锁定，无法加入', BizCode.ORDER_STATE);
    const members = team.memberWorkerIds ?? [];
    if (members.includes(workerId) || team.leaderWorkerId === workerId) {
      throw new BizException('你已在团队中', BizCode.FORBIDDEN);
    }
    team.memberWorkerIds = [...members, workerId];
    await this.teams.save(team);
    return { teamId, members: team.memberWorkerIds };
  }

  /** 平台审核锁定：商单进场前锁定团队，之后不可再改成员。 */
  async lock(teamId: number) {
    const team = await this.teams.findOne({ where: { id: teamId } });
    if (!team) throw new BizException('团队不存在', BizCode.NOT_FOUND);
    if ((team.memberWorkerIds ?? []).length === 0) {
      throw new BizException('团队尚无队员，不能锁定', BizCode.ORDER_STATE);
    }
    team.status = 2;
    team.lockedAt = new Date();
    await this.teams.save(team);
    return { teamId, status: team.status };
  }

  async detail(teamId: number) {
    const team = await this.teams.findOne({ where: { id: teamId } });
    if (!team) throw new BizException('团队不存在', BizCode.NOT_FOUND);
    return team;
  }
}
