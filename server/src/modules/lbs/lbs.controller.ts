import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { LbsService } from './lbs.service';

class GeocodeQuery {
  @IsString()
  address: string;
}

class DistanceQuery {
  @Type(() => Number) @IsNumber() lat1: number;
  @Type(() => Number) @IsNumber() lng1: number;
  @Type(() => Number) @IsNumber() lat2: number;
  @Type(() => Number) @IsNumber() lng2: number;
}

class FenceDto {
  @Type(() => Number) @IsNumber() currentLat: number;
  @Type(() => Number) @IsNumber() currentLng: number;
  @Type(() => Number) @IsNumber() targetLat: number;
  @Type(() => Number) @IsNumber() targetLng: number;
  @IsOptional() @Type(() => Number) @IsNumber() radius?: number;
}

@ApiTags('LBS')
@Controller('lbs')
export class LbsController {
  constructor(private readonly lbs: LbsService) {}

  @Get('geocode')
  @ApiOperation({ summary: '地址解析为经纬度（腾讯地图）' })
  geocode(@Query() q: GeocodeQuery) {
    return this.lbs.geocode(q.address);
  }

  @Get('distance')
  @ApiOperation({ summary: '两点距离 + 可读文案 + ETA' })
  distance(@Query() q: DistanceQuery) {
    return this.lbs.distance({ lat: q.lat1, lng: q.lng1 }, { lat: q.lat2, lng: q.lng2 });
  }

  @Post('check-fence')
  @ApiOperation({ summary: '围栏校验（上门签到用）' })
  checkFence(@Body() dto: FenceDto) {
    return this.lbs.checkFence(
      { lat: dto.currentLat, lng: dto.currentLng },
      { lat: dto.targetLat, lng: dto.targetLng },
      dto.radius,
    );
  }
}
