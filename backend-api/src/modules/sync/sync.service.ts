import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { SyncBatchDto } from './dto/sync.dto';

@Injectable()
export class SyncService {
  constructor(private readonly db: DatabaseService) {}

  async processBatch(dto: SyncBatchDto) {
    const results: {
      idempotencyKey: string;
      status: 'synced' | 'duplicate';
    }[] = [];

    for (const item of dto.items) {
      const insertRes = await this.db.query<{ id: string }>(
        `INSERT INTO sync_queue (device_id, entity, payload, status, idempotency_key, synced_at)
         VALUES ($1, $2, $3::jsonb, 'synced', $4, NOW())
         ON CONFLICT (idempotency_key) DO NOTHING
         RETURNING id`,
        [
          dto.deviceId,
          item.entity,
          JSON.stringify(item.payload),
          item.idempotencyKey,
        ],
      );

      results.push({
        idempotencyKey: item.idempotencyKey,
        status:
          insertRes.rowCount && insertRes.rowCount > 0 ? 'synced' : 'duplicate',
      });
    }

    return {
      deviceId: dto.deviceId,
      processed: results.length,
      synced: results.filter((r) => r.status === 'synced').length,
      duplicates: results.filter((r) => r.status === 'duplicate').length,
      results,
    };
  }
}
