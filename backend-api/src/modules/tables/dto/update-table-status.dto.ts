import { IsIn } from 'class-validator';
import { TableStatus } from '../entities/table.entity';

export class UpdateTableStatusDto {
  @IsIn([
    'kosong',
    'terisi',
    'menunggu_konfirmasi',
    'menunggu_bayar',
    'selesai',
  ])
  status!: TableStatus;
}
