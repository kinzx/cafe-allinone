import { DatabaseService } from '../../database/database.service';
import { CashService } from './cash.service';

describe('CashService', () => {
  let cashService: CashService;
  let db: { query: jest.Mock; withTransaction: jest.Mock };

  beforeEach(() => {
    db = { query: jest.fn(), withTransaction: jest.fn() };
    cashService = new CashService(db as unknown as DatabaseService);
  });

  it('computes expected cash and diff when closing a cash session', async () => {
    const mockClient = {
      query: jest
        .fn()
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'sess-1',
              user_id: 'user-1',
              shift_id: null,
              opening_cash: '500000',
              closing_cash: '0',
              expected_cash: '0',
              diff: '0',
              opened_at: new Date(),
              closed_at: null,
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ total: '250000' }] })
        .mockResolvedValueOnce({ rows: [{ total: '50000' }] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'sess-1',
              user_id: 'user-1',
              shift_id: null,
              opening_cash: '500000',
              closing_cash: '695000',
              expected_cash: '700000',
              diff: '-5000',
              opened_at: new Date(),
              closed_at: new Date(),
            },
          ],
        }),
    };
    db.withTransaction.mockImplementation(
      async (cb: (client: typeof mockClient) => Promise<unknown>) =>
        cb(mockClient),
    );

    const res = await cashService.closeSession('sess-1', {
      closingCash: 695000,
    });

    expect(res.expected).toBe(700000);
    expect(res.actual).toBe(695000);
    expect(res.diff).toBe(-5000);
  });
});
