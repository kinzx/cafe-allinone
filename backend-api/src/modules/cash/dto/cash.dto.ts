import {
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
} from 'class-validator';

export class OpenCashSessionDto {
  @IsNumber()
  @Min(0)
  openingCash!: number;

  @IsOptional()
  @IsUUID()
  shiftId?: string;
}

export class CloseCashSessionDto {
  @IsNumber()
  @Min(0)
  closingCash!: number;
}

export class CreateExpenseDto {
  @IsString()
  @Length(1, 50)
  category!: string;

  @IsNumber()
  @Min(0.01)
  amount!: number;

  @IsOptional()
  @IsString()
  note?: string;
}
