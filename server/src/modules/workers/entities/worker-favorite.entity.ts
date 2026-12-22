import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** C 端关注师傅关系：userId 为 C 端用户，workerId 为师傅档案 id。关注列表仅本人可见。 */
@Entity('worker_favorites')
export class WorkerFavorite {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column({ comment: '关注人 users.id' })
  userId: number;

  @Index()
  @Column({ comment: '被关注师傅 workers.id' })
  workerId: number;

  @CreateDateColumn()
  createdAt: Date;
}
