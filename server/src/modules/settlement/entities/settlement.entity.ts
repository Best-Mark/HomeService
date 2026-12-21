import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { SettlementStatus } from '../../../common/constants';

/** 分账流水：散单简单分账、商单复杂分账（领班提成 + 队员工时）统一落这里。 */
@Entity('settlements')
export class Settlement {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column({ length: 32 })
  settlementNo: string;

  @Index()
  @Column({ comment: '关联 orders.id' })
  orderId: number;

  @Column({ comment: '收款方 workers.id' })
  workerId: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0, comment: '平台佣金比例 %' })
  commissionRate: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  commissionAmount: string;

  @Column({ type: 'int', nullable: true, comment: '商单队员出勤工时（分钟）' })
  workMinutes: number | null;

  @Column({ type: 'tinyint', default: SettlementStatus.PENDING })
  status: SettlementStatus;

  @Column({ length: 128, nullable: true, comment: '质保金冻结批次号（商单）' })
  retentionBatch: string | null;

  @Column({ type: 'datetime', nullable: true })
  paidAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
