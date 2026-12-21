import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** 系统事件留痕：自愈、更新、失败恢复都记一笔，后台可查。 */
@Entity('system_logs')
export class SystemLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ length: 24, comment: 'heal / update / check / recover' })
  kind: string;

  @Column({ length: 32 })
  status: string; // success / partial / failed / running

  @Column({ length: 255 })
  message: string;

  @Column({ type: 'text', nullable: true })
  detail: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
