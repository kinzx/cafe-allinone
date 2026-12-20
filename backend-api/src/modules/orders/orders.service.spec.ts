import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '../../database/database.service';
import { EventsGateway } from '../events/events.gateway';
import { StockService } from '../stock/stock.service';
import { MidtransService } from './midtrans.service';
import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  let ordersService: OrdersService;
  let db: { query: jest.Mock; withTransaction: jest.Mock };
  let configService: { get: jest.Mock };
  let midtransService: {
    createQrisCharge: jest.Mock;
    verifyNotificationSignature: jest.Mock;
    isConfigured: jest.Mock;
  };
  let stockService: { deductStockForOrder: jest.Mock };
  let eventsGateway: {
    emitOrderCreated: jest.Mock;
    emitOrderStatusChanged: jest.Mock;
  };

  beforeEach(() => {
    db = {
      query: jest.fn(),
      withTransaction: jest.fn(),
    };
    configService = {
      get: jest.fn().mockReturnValue(15),
    };
    midtransService = {
      createQrisCharge: jest.fn(),
      verifyNotificationSignature: jest.fn(),
      isConfigured: jest.fn().mockReturnValue(false),
    };
    stockService = {
      deductStockForOrder: jest.fn().mockResolvedValue(undefined),
    };
    eventsGateway = {
      emitOrderCreated: jest.fn(),
      emitOrderStatusChanged: jest.fn(),
    };
    ordersService = new OrdersService(
      db as unknown as DatabaseService,
      configService as unknown as ConfigService,
      midtransService as unknown as MidtransService,
      stockService as unknown as StockService,
      eventsGateway as unknown as EventsGateway,
    );
  });

  it('creates a QR order and sets table status to menunggu_bayar', async () => {
    db.query.mockResolvedValueOnce({ rows: [{ table_id: 'table-1' }] });

    const mockClient = {
      query: jest
        .fn()
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'menu-1',
              name: 'Americano',
              price: '22000.00',
              active: true,
            },
          ],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'order-1',
              table_id: 'table-1',
              source: 'qr',
              customer_name: 'Budi',
              customer_phone: null,
              status: 'menunggu_pembayaran',
              subtotal: '44000.00',
              discount: '0',
              tax: '0',
              service_charge: '0',
              total: '44000.00',
              note: null,
              created_by: null,
              created_at: new Date(),
              paid_at: null,
              completed_at: null,
            },
          ],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'oi-1',
              order_id: 'order-1',
              menu_id: 'menu-1',
              qty: 2,
              price: '22000.00',
              note: null,
              status: 'antrian',
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] }),
    };
    db.withTransaction.mockImplementation(
      async (cb: (client: typeof mockClient) => Promise<unknown>) =>
        cb(mockClient),
    );

    const order = await ordersService.createQrOrder('valid-token', {
      customerName: 'Budi',
      items: [{ menuId: 'menu-1', qty: 2 }],
    });

    expect(order.status).toBe('menunggu_pembayaran');
    expect(order.total).toBe(44000);
    expect(order.items).toHaveLength(1);
    expect(mockClient.query).toHaveBeenLastCalledWith(
      "UPDATE tables SET status = 'menunggu_bayar' WHERE id = $1",
      ['table-1'],
    );
  });

  it('throws NotFoundException when QR token is invalid', async () => {
    db.query.mockResolvedValueOnce({ rows: [] });

    await expect(
      ordersService.createQrOrder('bad-token', {
        items: [{ menuId: 'menu-1', qty: 1 }],
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('rejects invalid barista status transition', async () => {
    const mockClient = {
      query: jest.fn().mockResolvedValueOnce({
        rows: [
          {
            id: 'order-1',
            status: 'menunggu_pembayaran',
          },
        ],
      }),
    };
    db.withTransaction.mockImplementation(
      async (cb: (client: typeof mockClient) => Promise<unknown>) =>
        cb(mockClient),
    );

    await expect(
      ordersService.updateBaristaOrderStatus('order-1', 'siap'),
    ).rejects.toThrow(BadRequestException);
  });
});
