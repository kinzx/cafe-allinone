import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsObject,
  IsString,
  Length,
  ValidateNested,
} from 'class-validator';

export class SyncItemDto {
  @IsString()
  @Length(1, 50)
  entity!: string;

  @IsObject()
  payload!: Record<string, unknown>;

  @IsString()
  @Length(1, 100)
  idempotencyKey!: string;
}

export class SyncBatchDto {
  @IsString()
  @Length(1, 100)
  deviceId!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => SyncItemDto)
  items!: SyncItemDto[];
}
