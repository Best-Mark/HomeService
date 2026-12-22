import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/**
 * 退款幂等记录：每笔订单每次退款只有一个 reason 键，重复调用不会重复退款/重复记账。
 * 网关未接入时记录 PENDING_GATEWAY + 明确文案，接入后按幂等键补发，不漏不重。
 */
@Entity('refund_records')
export class RefundRecord {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column({ length: 64, comment: '幂等键：orderNo + reason' })
  idempotencyKey: string;

  @Index()
  @Column({ length: 64, comment: '订单号' })
  orderNo: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: string;

  @Column({ length: 64 })
  reason: string;

  @Column({ length: 32, default: 'PENDING_GATEWAY', comment: 'PENDING_GATEWAY / REFUNDED / FAILED' })
  status: string;

  @Column({ type: 'text', nullable: true, comment: '网关返回或失败原因' })
  detail: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
