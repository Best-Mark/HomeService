import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { WithdrawalStatus } from '../../../common/constants';

/** 提现申请：状态流转为 待审核 → 已打款 / 已驳回，驳回不计入余额占用。 */
@Entity('withdrawals')
export class Withdrawal {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column({ length: 32 })
  withdrawalNo: string;

  @Index()
  @Column({ comment: '关联 workers.id' })
  workerId: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  fee: string;

  @Column({ type: 'tinyint', default: WithdrawalStatus.PENDING })
  status: WithdrawalStatus;

  @Column({ length: 16 })
  target: string;

  @Column({ length: 120, comment: '仅存掩码，私钥/完整账号不落本表' })
  accountSnapshot: string;

  @Column({ length: 64, nullable: true })
  accountName: string | null;

  @Column({ type: 'text', nullable: true })
  remark: string | null;

  @Column({ type: 'datetime', nullable: true })
  paidAt: Date | null;

  @CreateDateColumn()
  requestedAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
