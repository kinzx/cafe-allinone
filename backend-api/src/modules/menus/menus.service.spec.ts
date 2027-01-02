import { DatabaseService } from '../../database/database.service';
import { MenusService } from './menus.service';

describe('MenusService', () => {
  let menusService: MenusService;
  let db: { query: jest.Mock; withTransaction: jest.Mock };

  beforeEach(() => {
    db = {
      query: jest.fn(),
      withTransaction: jest.fn(),
    };
    menusService = new MenusService(db as unknown as DatabaseService);
  });

  it('groups active menus under their categories', async () => {
    db.query
      .mockResolvedValueOnce({
        rows: [{ id: 'cat-1', name: 'Kopi', sort: 1, active: true }],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            id: 'menu-1',
            category_id: 'cat-1',
            name: 'Americano',
            description: 'Hot/Ice',
            price: '22000.00',
            image_url: null,
            active: true,
            created_at: new Date(),
            updated_at: new Date(),
          },
        ],
      });

    const result = await menusService.getActiveCategoriesWithMenus();

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Kopi');
    expect(result[0].menus[0].price).toBe(22000);
  });

  it('imports menus transactionally, auto-creates categories, and upserts existing', async () => {
    const client = {
      query: jest
        .fn()
        // existing categories
        .mockResolvedValueOnce({
          rows: [{ id: 'cat-1', name: 'Kopi', sort: 1, active: true }],
        })
        // existing menus
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'menu-1',
              category_id: 'cat-1',
              name: 'Americano',
              description: 'Old desc',
              price: '20000.00',
              image_url: null,
              active: true,
              created_at: new Date(),
              updated_at: new Date(),
            },
          ],
        })
        // UPDATE Americano
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'menu-1',
              category_id: 'cat-1',
              name: 'Americano',
              description: 'Old desc',
              price: '25000.00',
              image_url: null,
              active: false,
              created_at: new Date(),
              updated_at: new Date(),
            },
          ],
        })
        // INSERT category Teh
        .mockResolvedValueOnce({
          rows: [{ id: 'cat-2', name: 'Teh', sort: 2, active: true }],
        })
        // INSERT menu Matcha
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'menu-2',
              category_id: 'cat-2',
              name: 'Matcha',
              description: null,
              price: '30000.00',
              image_url: null,
              active: true,
              created_at: new Date(),
              updated_at: new Date(),
            },
          ],
        }),
    };
    db.withTransaction.mockImplementation(
      (cb: (c: typeof client) => Promise<unknown>) => cb(client),
    );

    const summary = await menusService.importMenus({
      mode: 'upsert',
      rows: [
        { name: 'americano', category: 'kopi', price: 25000, active: false },
        { name: 'Matcha', category: 'Teh', price: 30000, active: true },
      ],
    });

    expect(summary).toEqual({
      created: 1,
      updated: 1,
      skipped: 0,
      categoriesCreated: 1,
      totalProcessed: 2,
    });
  });
});
