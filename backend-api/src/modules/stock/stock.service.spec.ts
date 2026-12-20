import { PoolClient } from 'pg';
import { DatabaseService } from '../../database/database.service';
import { EventsGateway } from '../events/events.gateway';
import { StockService } from './stock.service';

describe('StockService', () => {
  let stockService: StockService;
  let db: { query: jest.Mock; withTransaction: jest.Mock };
  let eventsGateway: { emitStockLow: jest.Mock };

  beforeEach(() => {
    db = { query: jest.fn(), withTransaction: jest.fn() };
    eventsGateway = { emitStockLow: jest.fn() };
    stockService = new StockService(
      db as unknown as DatabaseService,
      eventsGateway as unknown as EventsGateway,
    );
  });

  it('deducts recipe stock on order payment and emits stock.low alert when below min_stock', async () => {
    const client = {
      query: jest
        .fn()
        .mockResolvedValueOnce({
          rows: [
            {
              ingredient_id: 'ing-1',
              ingredient_name: 'Biji Kopi',
              unit: 'gram',
              total_qty: '36',
            },
          ],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'ing-1',
              name: 'Biji Kopi',
              unit: 'gram',
              stock: '80',
              min_stock: '100',
              active: true,
              created_at: new Date(),
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] }),
    };

    await stockService.deductStockForOrder(
      client as unknown as PoolClient,
      'order-1',
    );

    expect(eventsGateway.emitStockLow).toHaveBeenCalledWith({
      ingredientId: 'ing-1',
      name: 'Biji Kopi',
      stock: 80,
      minStock: 100,
      unit: 'gram',
    });
  });
});
