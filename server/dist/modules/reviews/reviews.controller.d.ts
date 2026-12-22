import type { Request } from 'express';
import { CreateReviewDto } from './dto/review.dto';
import { ReviewsService } from './reviews.service';
interface AuthedRequest extends Request {
    user: {
        id: number;
    };
}
export declare class ReviewsController {
    private readonly reviews;
    constructor(reviews: ReviewsService);
    rate(req: AuthedRequest, orderId: number, dto: CreateReviewDto): Promise<{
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
}
export {};
