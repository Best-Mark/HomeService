import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

/** B 端企业档案：营业执照实名认证 + 对结算账期。 */
@Entity('companies')
export class Company {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column({ comment: '关联 users.id（角色 company）' })
  userId: number;

  @Column({ length: 128 })
  name: string;

  @Column({ length: 64, nullable: true, comment: '统一社会信用代码（脱敏存储）' })
  licenseNo: string | null;

  @Column({ length: 512, nullable: true })
  licenseImage: string | null;

  @Column({ type: 'tinyint', default: 0, comment: '0 待审 1 已认证 2 驳回' })
  verified: number;

  @Column({ type: 'tinyint', default: 0, comment: '账期：0 即时 1 月结 2 季结' })
  billingCycle: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  creditLimit: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
