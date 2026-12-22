import { Repository } from 'typeorm';
import { OrdersService } from '../orders/orders.service';
import { WorkersService } from '../workers/workers.service';
import { CreateReviewDto } from './dto/review.dto';
import { Review } from './entities/review.entity';
export declare class ReviewsService {
    private readonly reviews;
    private readonly orders;
    private readonly workers;
    constructor(reviews: Repository<Review>, orders: OrdersService, workers: WorkersService);
    rate(customerId: number, orderId: number, dto: CreateReviewDto): Promise<{
        id: number;
        orderId: number;
        rating: number;
        comment: string;
        createdAt: Date;
    }>;
    byWorker(workerId: number, limit?: number): Promise<{
        id: number;
        orderId: number;
        rating: number;
        comment: string;
        createdAt: Date;
    }[]>;
    stats(workerId: number): Promise<{
        rating: number;
        reviewCount: number;
    }>;
    private recalc;
    private serialize;
}
