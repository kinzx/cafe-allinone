import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '../../database/database.service';
import { AuditService } from '../audit/audit.service';
import { EventsGateway } from '../events/events.gateway';
import { OrderTimeoutService } from './order-timeout.service';

describe('OrderTimeoutService', () => {
  it('expires unpaid orders older than timeout and frees empty tables', async () => {
    const client = {
      query: jest
        .fn()
        .mockResolvedValueOnce({
          rows: [{ id: 'order-1', table_id: 'table-1' }],
        })
        .mockResolvedValueOnce({ rows: [] }) // payments update
        .mockResolvedValueOnce({ rows: [{ count: '0' }] }) // active check
        .mockResolvedValueOnce({ rows: [] }), // table reset
    };

    const db = {
      withTransaction: jest.fn(
        async (cb: (c: typeof client) => Promise<number>) => cb(client),
      ),
    };
    const eventsGateway = { emitOrderStatusChanged: jest.fn() };
    const auditService = { log: jest.fn().mockResolvedValue(undefined) };

    const moduleRef = await Test.createTestingModule({
      providers: [
        OrderTimeoutService,
        { provide: DatabaseService, useValue: db },
        {
          provide: ConfigService,
          useValue: { get: jest.fn().mockReturnValue(15) },
        },
        { provide: EventsGateway, useValue: eventsGateway },
        { provide: AuditService, useValue: auditService },
      ],
    }).compile();

    const service = moduleRef.get(OrderTimeoutService);
    const expiredCount = await service.expireUnpaidOrders();

    expect(expiredCount).toBe(1);
    expect(eventsGateway.emitOrderStatusChanged).toHaveBeenCalledWith({
      orderId: 'order-1',
      status: 'kedaluwarsa',
    });
    expect(auditService.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'order.expired',
        entity: 'order',
        entityId: 'order-1',
      }),
    );
  });
});
