import { IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { PaymentMethod } from '../entities/order.entity';

export class ConfirmPaymentDto {
  @IsOptional()
  @IsIn(['cash', 'qris', 'debit', 'credit', 'ewallet'])
  method?: PaymentMethod;

  @IsOptional()
  @IsNumber()
  @Min(0.01)
  amount?: number;
}

export class QrisWebhookDto {
  @IsString()
  gatewayRef!: string;

  @IsIn(['paid', 'failed'])
  status!: 'paid' | 'failed';
}
