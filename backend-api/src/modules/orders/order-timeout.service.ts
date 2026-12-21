import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '../../database/database.service';
import { AuditService } from '../audit/audit.service';
import { EventsGateway } from '../events/events.gateway';

interface ExpiredOrderRow {
  id: string;
  table_id: string | null;
}

@Injectable()
export class OrderTimeoutService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OrderTimeoutService.name);
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly db: DatabaseService,
    private readonly configService: ConfigService,
    private readonly eventsGateway: EventsGateway,
    private readonly auditService: AuditService,
  ) {}

  onModuleInit(): void {
    // Run every 60 seconds; unref so it never blocks process shutdown or tests
    this.timer = setInterval(() => {
      this.expireUnpaidOrders().catch((err) => {
        this.logger.warn(
          `Order timeout sweep failed: ${err instanceof Error ? err.message : 'unknown'}`,
        );
      });
    }, 60_000);
    this.timer.unref?.();
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async expireUnpaidOrders(): Promise<number> {
    const timeoutMinutes = Number(
      this.configService.get<number>('ORDER_PAYMENT_TIMEOUT_MINUTES', 15),
    );
    const safeMinutes =
      Number.isFinite(timeoutMinutes) && timeoutMinutes > 0
        ? Math.floor(timeoutMinutes)
        : 15;

    return this.db.withTransaction(async (client) => {
      const expiredRes = await client.query<ExpiredOrderRow>(
        `UPDATE orders
         SET status = 'kedaluwarsa'
         WHERE status = 'menunggu_pembayaran'
           AND paid_at IS NULL
           AND created_at < NOW() - ($1::int * INTERVAL '1 minute')
         RETURNING id, table_id`,
        [safeMinutes],
      );

      if (expiredRes.rows.length === 0) {
        return 0;
      }

      const expiredIds = expiredRes.rows.map((r) => r.id);
      await client.query(
        `UPDATE payments
         SET status = 'failed'
         WHERE order_id = ANY($1::uuid[]) AND status = 'pending'`,
        [expiredIds],
      );

      const tableIds = [
        ...new Set(
          expiredRes.rows
            .map((r) => r.table_id)
            .filter((id): id is string => Boolean(id)),
        ),
      ];

      for (const tableId of tableIds) {
        const activeCheck = await client.query<{ count: string }>(
          `SELECT COUNT(*) AS count
           FROM orders
           WHERE table_id = $1
             AND status IN ('menunggu_pembayaran', 'dibayar', 'antrian', 'diproses', 'siap')`,
          [tableId],
        );
        if (Number(activeCheck.rows[0]?.count ?? 0) === 0) {
          await client.query(
            "UPDATE tables SET status = 'kosong' WHERE id = $1",
            [tableId],
          );
        }
      }

      for (const row of expiredRes.rows) {
        this.eventsGateway.emitOrderStatusChanged({
          orderId: row.id,
          status: 'kedaluwarsa',
        });
        await this.auditService.log({
          action: 'order.expired',
          entity: 'order',
          entityId: row.id,
          after: { status: 'kedaluwarsa', timeoutMinutes: safeMinutes },
        });
      }

      this.logger.log(
        `Expired ${expiredRes.rows.length} unpaid order(s) older than ${safeMinutes} minutes`,
      );
      return expiredRes.rows.length;
    });
  }
}
