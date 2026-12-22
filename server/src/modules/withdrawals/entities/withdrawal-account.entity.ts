import { Column, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

/** 师傅收款账户：明文加密存储，任何列表接口只下发掩码。 */
@Entity('withdrawal_accounts')
@Index(['workerId', 'type'], { unique: true })
export class WithdrawalAccount {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ comment: '关联 workers.id' })
  workerId: number;

  @Column({ length: 16 })
  type: string;

  @Column({ type: 'text', comment: 'AES-256-GCM 加密后的账号' })
  accountEncrypted: string;

  @Column({ length: 64 })
  accountName: string;

  @Column({ length: 64, nullable: true })
  bankName: string | null;

  @UpdateDateColumn()
  updatedAt: Date;
}
