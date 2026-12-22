import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CertificateStatus } from '../../../common/constants';

/** 结业证书：培训机构录入成绩、考核及格后生成，与个人信息强绑定，一人一码。 */
@Entity('certificates')
export class Certificate {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column({ length: 32, comment: 'HT-XXXX-XXXX-XXXX' })
  code: string;

  @Index()
  @Column({ length: 32, nullable: true, comment: '批量发证批次号' })
  batchNo: string | null;

  @Column({ comment: '发证培训机构（users.id，角色 institution）' })
  institutionId: number;

  @Column({ type: 'simple-json', nullable: true, comment: '证书认可的培训工种（师傅技能唯一来源）' })
  skills: string[] | null;

  @Column({ length: 64 })
  traineeName: string;

  @Index()
  @Column({ length: 64, nullable: true, comment: '学员手机号 HMAC，用于入职校验' })
  traineePhoneHash: string | null;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  score: string;

  @Column({ type: 'date' })
  issuedAt: string;

  @Column({ type: 'tinyint', default: CertificateStatus.ISSUED })
  status: CertificateStatus;

  @Column({ nullable: true, comment: '核销时绑定的师傅档案 id' })
  verifiedWorkerId: number | null;

  @Column({ type: 'datetime', nullable: true })
  verifiedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
