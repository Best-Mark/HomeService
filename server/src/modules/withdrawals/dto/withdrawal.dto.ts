import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString, Length, Min } from 'class-validator';
import { WithdrawalTarget } from '../../../common/constants';

export class BindWithdrawalAccountDto {
  @IsEnum(WithdrawalTarget)
  target: WithdrawalTarget;

  @IsString()
  @Length(4, 80)
  account: string;

  @IsString()
  @Length(1, 64)
  accountName: string;

  @IsOptional()
  @IsString()
  @Length(0, 64)
  bankName?: string;
}

export class ApplyWithdrawalDto {
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount: number;

  @IsEnum(WithdrawalTarget)
  target: WithdrawalTarget;

  @IsOptional()
  @IsString()
  @Length(0, 100)
  remark?: string;
}

export class WithdrawalDecisionDto {
  @IsOptional()
  @IsString()
  @Length(0, 200)
  remark?: string;
}
