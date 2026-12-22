import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreateReviewDto } from './dto/review.dto';
import { ReviewsService } from './reviews.service';

interface AuthedRequest extends Request {
  user: { id: number };
}

@ApiTags('客户评价')
@Controller('reviews')
@UseGuards(RolesGuard)
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Post('orders/:orderId')
  @ApiOperation({ summary: '客户评价订单（一单一评）' })
  rate(@Req() req: AuthedRequest, @Param('orderId') orderId: number, @Body() dto: CreateReviewDto) {
    return this.reviews.rate(req.user.id, Number(orderId), dto);
  }

  @Public()
  @Get('worker/:workerId')
  @ApiOperation({ summary: 'C 端浏览师傅评价' })
  byWorker(@Param('workerId') workerId: number, @Query('limit') limit?: number) {
    return this.reviews.byWorker(Number(workerId), limit);
  }
}
