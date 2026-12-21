import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

/** B 端商单作业团队：领班 + 队员，签到/进度/分账都挂在团队上。 */
@Entity('teams')
export class Team {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ comment: '关联 orders.id（商单）' })
  orderId: number;

  @Column({ comment: '领班 workers.id' })
  leaderWorkerId: number;

  @Column({ type: 'simple-array', nullable: true, comment: '队员 workers.id 列表' })
  memberWorkerIds: number[] | null;

  @Column({ type: 'tinyint', default: 0, comment: '0 组队中 1 待平台审核 2 已锁定 3 作业中 4 已验收' })
  status: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  depositAmount: string;

  @Column({ type: 'datetime', nullable: true })
  lockedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
