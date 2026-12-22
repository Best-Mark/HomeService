import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

/** 客户评价：一单一评，评分回填 workers.rating 用于推荐。 */
@Entity('reviews')
export class Review {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column({ comment: '关联 orders.id' })
  orderId: number;

  @Index()
  @Column({ comment: '关联 workers.id' })
  workerId: number;

  @Column({ comment: '关联 users.id（客户）' })
  customerId: number;

  @Column({ type: 'tinyint', comment: '评分 1-5' })
  rating: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  comment: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
