import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { WorkerStatus } from '../../../common/constants';

/** 师傅档案（供给侧）：与 users 一对一，技能/评级/位置/接单状态都在这里。 */
@Entity('workers')
export class Worker {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column({ comment: '关联 users.id' })
  userId: number;

  @Index({ unique: true })
  @Column({ length: 32 })
  certificateCode: string;

  @Column({ length: 64 })
  realName: string;

  @Index({ unique: true })
  @Column({ length: 64, nullable: true, comment: '身份证 HMAC，唯一性检索；明文不落库' })
  idCardHash: string | null;

  @Column({ length: 256, nullable: true, select: false, comment: '身份证号 AES 加密存储' })
  idCardEncrypted: string | null;

  @Column({ type: 'datetime', nullable: true, comment: '实名认证通过时间' })
  verifiedAt: Date | null;

  @Column({ length: 128, nullable: true, comment: '身份证人像面私密照片 token（非公开 URL）' })
  idPhotoFront: string | null;

  @Column({ length: 128, nullable: true, comment: '身份证国徽面私密照片 token（非公开 URL）' })
  idPhotoBack: string | null;

  @Column({ type: 'simple-json', nullable: true, comment: '技能标签：["日常保洁","除尘除螨"]' })
  skills: string[] | null;

  @Column({ type: 'simple-array', nullable: true, comment: '服务网格 geohash 前缀' })
  serviceGrids: string[] | null;

  @Column({ type: 'decimal', precision: 4, scale: 2, default: 5 })
  rating: string;

  @Column({ default: 0 })
  completedOrders: number;

  @Column({ type: 'int', default: 0, comment: '客户评价数' })
  reviewCount: number;

  @Column({ type: 'int', default: 20, comment: 'EDA 预计到达分钟数（缓存值）' })
  etaMinutes: number;

  @Column({ type: 'tinyint', default: WorkerStatus.PENDING })
  status: WorkerStatus;

  @Column({ type: 'double', nullable: true })
  latitude: number | null;

  @Column({ type: 'double', nullable: true })
  longitude: number | null;

  @Column({ type: 'datetime', nullable: true })
  locationUpdatedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
