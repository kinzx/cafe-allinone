import { IsIn } from 'class-validator';

export class UpdateBaristaStatusDto {
  @IsIn(['diproses', 'siap', 'selesai'])
  status!: 'diproses' | 'siap' | 'selesai';
}
