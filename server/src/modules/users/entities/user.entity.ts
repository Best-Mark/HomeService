import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserRole, UserStatus } from '../../../common/constants';

/** 平台统一账号。账户资料（users）与师傅档案（workers）严格分离，禁止混用。 */
@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column({ length: 64, nullable: true, comment: '后台/账号登录用户名' })
  username: string | null;

  @Index({ unique: true })
  @Column({ length: 64, nullable: true, comment: '微信 openid' })
  openid: string | null;

  @Index({ unique: true })
  @Column({ length: 64, nullable: true, comment: '微信 unionid（多小程序打通）' })
  unionid: string | null;

  @Index({ unique: true })
  @Column({ length: 32, nullable: true, comment: '手机号（加密存储，查询用 phoneHash）' })
  phone: string | null;

  @Index()
  @Column({ length: 64, nullable: true, comment: '手机号 HMAC，用于唯一性检索' })
  phoneHash: string | null;

  @Column({ length: 128, nullable: true, select: false })
  passwordHash: string | null;

  @Column({ length: 64, default: '微信用户' })
  nickname: string;

  @Column({ length: 512, nullable: true })
  avatar: string | null;

  @Column({ type: 'simple-json', default: () => "'[\"customer\"]'" })
  roles: UserRole[];

  @Column({ type: 'tinyint', default: UserStatus.ACTIVE })
  status: UserStatus;

  @Column({ type: 'datetime', nullable: true })
  lastLoginAt: Date | null;

  @Column({ length: 64, nullable: true, comment: '申请的邀请码' })
  inviteCode: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
