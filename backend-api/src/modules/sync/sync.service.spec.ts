import { DatabaseService } from '../../database/database.service';
import { SyncService } from './sync.service';

describe('SyncService', () => {
  it('marks new items as synced and repeated idempotency keys as duplicate', async () => {
    const db = {
      query: jest
        .fn()
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 'sync-1' }] })
        .mockResolvedValueOnce({ rowCount: 0, rows: [] }),
    };
    const syncService = new SyncService(db as unknown as DatabaseService);

    const res = await syncService.processBatch({
      deviceId: 'android-pos-1',
      items: [
        { entity: 'order', payload: { total: 22000 }, idempotencyKey: 'key-1' },
        { entity: 'order', payload: { total: 22000 }, idempotencyKey: 'key-1' },
      ],
    });

    expect(res.synced).toBe(1);
    expect(res.duplicates).toBe(1);
  });
});
