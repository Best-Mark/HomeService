import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { OrderStatus, OrderType, PaymentStatus } from '../../../common/constants';

/** 散单与商单共用主表，type 区分；商单的团队/分账用关联表扩展。 */
@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column({ length: 32 })
  orderNo: string;

  @Column({ type: 'tinyint' })
  type: OrderType;

  @Index()
  @Column({ comment: '下单用户 users.id（C端个人或B端企业账号）' })
  customerId: number;

  @Index()
  @Column({ nullable: true, comment: '接单师傅 workers.id' })
  workerId: number | null;

  @Column({ type: 'tinyint', default: 0, comment: '撮合方式：0=抢单，1=指定师傅' })
  assignMode: number;

  @Index()
  @Column({ nullable: true, comment: '指定师傅 workers.id（下单时预填，不进抢单大厅）' })
  preferredWorkerId: number | null;

  @Column({ type: 'tinyint', default: 0, comment: '指定单状态：0=无，1=待师傅确认，2=待用户决策，3=已确认' })
  directState: number;

  @Column({ type: 'datetime', nullable: true, comment: '指定单用户决策截止时间，超时自动取消退款' })
  decisionDeadline: Date | null;

  @Column({ type: 'datetime', nullable: true, comment: '指定师傅确认截止时间，超时转用户决策' })
  directConfirmDeadline: Date | null;

  @Column({ nullable: true, comment: '商单团队 teams.id' })
  teamId: number | null;

  @Column({ length: 64 })
  serviceType: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'simple-json', nullable: true, comment: '语音转文字/图片地址等附件' })
  attachments: string[] | null;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: string;

  @Column({ type: 'tinyint', default: OrderStatus.PENDING_PAYMENT })
  status: OrderStatus;

  @Column({ type: 'tinyint', default: PaymentStatus.PENDING })
  paymentStatus: PaymentStatus;

  @Column({ type: 'datetime', nullable: true, comment: '预约上门时间（精确到 2 小时段）' })
  serviceAt: Date | null;

  @Column({ type: 'int', nullable: true })
  durationHours: number | null;

  @Column({ length: 512, nullable: true, comment: '服务地址（脱敏展示）' })
  address: string | null;

  @Column({ type: 'double', nullable: true })
  latitude: number | null;

  @Column({ type: 'double', nullable: true })
  longitude: number | null;

  @Column({ type: 'int', default: 5000, comment: '智能匹配半径（米）' })
  matchRadius: number;

  @Column({ type: 'datetime', nullable: true, comment: '师傅接单时间' })
  acceptedAt: Date | null;

  @Column({ type: 'datetime', nullable: true, comment: '师傅上门签到时间' })
  checkedInAt: Date | null;

  @Column({ type: 'datetime', nullable: true, comment: '师傅开始服务时间' })
  startedAt: Date | null;

  @Column({ type: 'datetime', nullable: true, comment: '师傅完工时间' })
  completedAt: Date | null;

  @Column({ type: 'datetime', nullable: true, comment: '客户确认或超时自动完成时间' })
  confirmedAt: Date | null;

  @Column({ type: 'datetime', nullable: true, comment: '需求有效期，到期未接单自动下架' })
  expiresAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
