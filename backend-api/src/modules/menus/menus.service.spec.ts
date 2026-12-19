import { DatabaseService } from '../../database/database.service';
import { MenusService } from './menus.service';

describe('MenusService', () => {
  let menusService: MenusService;
  let db: { query: jest.Mock };

  beforeEach(() => {
    db = { query: jest.fn() };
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
});
