import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';

export class CreateTableDto {
  @IsInt()
  @Min(1)
  @Max(999)
  number!: number;

  @IsOptional()
  @IsString()
  @Length(1, 50)
  area?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  capacity?: number;

  @IsOptional()
  @IsBoolean()
  isMeetingRoom?: boolean;
}

export class UpdateTableDto {
  @IsOptional()
  @IsString()
  @Length(1, 50)
  area?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  capacity?: number;

  @IsOptional()
  @IsBoolean()
  isMeetingRoom?: boolean;
}
