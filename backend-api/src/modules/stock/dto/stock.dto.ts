import {
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
} from 'class-validator';

export class CreateIngredientDto {
  @IsString()
  @Length(1, 100)
  name!: string;

  @IsString()
  @Length(1, 20)
  unit!: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  stock?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  minStock?: number;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateIngredientDto {
  @IsOptional()
  @IsString()
  @Length(1, 100)
  name?: string;

  @IsOptional()
  @IsString()
  @Length(1, 20)
  unit?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  minStock?: number;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class RecordStockMovementDto {
  @IsIn(['in', 'out', 'waste', 'opname', 'adjust'])
  type!: 'in' | 'out' | 'waste' | 'opname' | 'adjust';

  @IsNumber()
  @Min(0)
  qty!: number;

  @IsOptional()
  @IsString()
  note?: string;
}

export class UpsertRecipeDto {
  @IsUUID()
  menuId!: string;

  @IsUUID()
  ingredientId!: string;

  @IsNumber()
  @Min(0.001)
  qty!: number;
}
