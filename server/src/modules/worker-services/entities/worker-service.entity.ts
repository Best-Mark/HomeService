import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { WorkerServiceStatus } from '../../../common/constants';

/** 师傅自主推广的服务：一条服务一个推广码，链接可独立分享。 */
@Entity('worker_services')
export class WorkerService {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ comment: '关联 workers.id' })
  workerId: number;

  @Column({ length: 60 })
  title: string;

  @Column({ length: 40 })
  serviceType: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: string;

  @Column({ type: 'int', default: 1, comment: '预计服务时长（小时）' })
  durationHours: number;

  @Column({ length: 300, nullable: true })
  coverUrl: string | null;

  @Index({ unique: true })
  @Column({ length: 16, comment: '推广码（分享链接唯一标识）' })
  promoCode: string;

  @Column({ type: 'tinyint', default: WorkerServiceStatus.ONLINE })
  status: WorkerServiceStatus;

  @Column({ default: 0 })
  viewCount: number;

  @Column({ default: 0 })
  orderCount: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
