import { NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { MenusService } from '../menus/menus.service';
import { TablesService } from './tables.service';

describe('TablesService', () => {
  let tablesService: TablesService;
  let db: { query: jest.Mock; withTransaction: jest.Mock };
  let menusService: { getActiveCategoriesWithMenus: jest.Mock };

  beforeEach(() => {
    db = {
      query: jest.fn(),
      withTransaction: jest.fn(),
    };
    menusService = {
      getActiveCategoriesWithMenus: jest.fn().mockResolvedValue([]),
    };
    tablesService = new TablesService(
      db as unknown as DatabaseService,
      menusService as unknown as MenusService,
    );
  });

  it('returns table and active categories for valid QR token', async () => {
    db.query.mockResolvedValue({
      rows: [
        {
          id: 'table-1',
          number: 1,
          area: 'Indoor',
          capacity: 4,
          status: 'kosong',
          active: true,
          qr_token: 'abc123',
          created_at: new Date(),
        },
      ],
    });

    const result = await tablesService.getCustomerTableAndMenu('abc123');

    expect(result.table.number).toBe(1);
    expect(result.categories).toEqual([]);
  });

  it('throws NotFoundException for unknown QR token', async () => {
    db.query.mockResolvedValue({ rows: [] });

    await expect(
      tablesService.getCustomerTableAndMenu('invalid-token'),
    ).rejects.toThrow(NotFoundException);
  });
});
