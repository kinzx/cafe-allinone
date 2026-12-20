import { randomUUID } from 'crypto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PoolClient } from 'pg';
import { DatabaseService } from '../../database/database.service';
import { EventsGateway } from '../events/events.gateway';
import { StockService } from '../stock/stock.service';
import { CreateOrderDto, CreatePosOrderDto } from './dto/create-order.dto';
import {
  ConfirmPaymentDto,
  MidtransWebhookDto,
  QrisWebhookDto,
} from './dto/payment.dto';
import { MidtransService } from './midtrans.service';
import {
  OrderEntity,
  OrderItemEntity,
  OrderItemStatus,
  OrderSource,
  OrderStatus,
  PaymentEntity,
  PaymentMethod,
  PaymentStatus,
} from './entities/order.entity';

interface OrderRow {
  id: string;
  table_id: string | null;
  table_number?: number | null;
  source: OrderSource;
  customer_name: string | null;
  customer_phone: string | null;
  status: OrderStatus;
  subtotal: string;
  discount: string;
  tax: string;
  service_charge: string;
  total: string;
  note: string | null;
  created_by: string | null;
  created_at: Date;
  paid_at: Date | null;
  completed_at: Date | null;
}

interface OrderItemRow {
  id: string;
  order_id: string;
  menu_id: string;
  menu_name?: string;
  qty: number;
  price: string;
  note: string | null;
  status: OrderItemStatus;
}

interface PaymentRow {
  id: string;
  order_id: string;
  method: PaymentMethod;
  amount: string;
  status: PaymentStatus;
  gateway_ref: string | null;
  paid_at: Date | null;
  created_at: Date;
}

interface MenuPriceRow {
  id: string;
  name: string;
  price: string;
  active: boolean;
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly db: DatabaseService,
    private readonly configService: ConfigService,
    private readonly midtransService: MidtransService,
    private readonly stockService: StockService,
    private readonly eventsGateway: EventsGateway,
  ) {}

  private mapOrder(row: OrderRow, items?: OrderItemEntity[]): OrderEntity {
    return {
      id: row.id,
      tableId: row.table_id,
      tableNumber: row.table_number ?? null,
      source: row.source,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      status: row.status,
      subtotal: Number(row.subtotal),
      discount: Number(row.discount),
      tax: Number(row.tax),
      serviceCharge: Number(row.service_charge),
      total: Number(row.total),
      note: row.note,
      createdBy: row.created_by,
      createdAt: row.created_at,
      paidAt: row.paid_at,
      completedAt: row.completed_at,
      ...(items !== undefined ? { items } : {}),
    };
  }

  private mapItem(row: OrderItemRow): OrderItemEntity {
    return {
      id: row.id,
      orderId: row.order_id,
      menuId: row.menu_id,
      ...(row.menu_name ? { menuName: row.menu_name } : {}),
      qty: row.qty,
      price: Number(row.price),
      note: row.note,
      status: row.status,
    };
  }

  private mapPayment(row: PaymentRow): PaymentEntity {
    return {
      id: row.id,
      orderId: row.order_id,
      method: row.method,
      amount: Number(row.amount),
      status: row.status,
      gatewayRef: row.gateway_ref,
      paidAt: row.paid_at,
      createdAt: row.created_at,
    };
  }

  private async resolveTableIdByToken(token: string): Promise<string> {
    const result = await this.db.query<{ table_id: string }>(
      `SELECT q.table_id
       FROM qr_codes q
       INNER JOIN tables t ON t.id = q.table_id
       WHERE q.token = $1 AND q.active = TRUE AND t.active = TRUE`,
      [token],
    );
    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException('Meja tidak ditemukan');
    }
    return row.table_id;
  }

  private async insertOrderWithItems(
    client: PoolClient,
    params: {
      tableId: string | null;
      source: OrderSource;
      status: OrderStatus;
      dto: CreateOrderDto;
      createdBy: string | null;
      paidImmediately?: boolean;
    },
  ): Promise<OrderEntity> {
    const menuIds = [...new Set(params.dto.items.map((item) => item.menuId))];
    const menuRes = await client.query<MenuPriceRow>(
      'SELECT id, name, price, active FROM menus WHERE id = ANY($1::uuid[])',
      [menuIds],
    );
    const menuMap = new Map(menuRes.rows.map((m) => [m.id, m]));

    let subtotal = 0;
    const resolvedItems = params.dto.items.map((item) => {
      const menu = menuMap.get(item.menuId);
      if (!menu || !menu.active) {
        throw new BadRequestException(
          `Menu ${item.menuId} tidak tersedia atau tidak aktif`,
        );
      }
      const price = Number(menu.price);
      subtotal += price * item.qty;
      return {
        menuId: item.menuId,
        menuName: menu.name,
        qty: item.qty,
        price,
        note: item.note ?? null,
      };
    });

    const total = subtotal;
    const paidAtSql = params.paidImmediately ? 'NOW()' : 'NULL';

    const orderRes = await client.query<OrderRow>(
      `INSERT INTO orders (
         table_id, source, customer_name, customer_phone, status,
         subtotal, discount, tax, service_charge, total, note, created_by, paid_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, 0, 0, 0, $6, $7, $8, ${paidAtSql})
       RETURNING *`,
      [
        params.tableId,
        params.source,
        params.dto.customerName ?? null,
        params.dto.customerPhone ?? null,
        params.status,
        total,
        params.dto.note ?? null,
        params.createdBy,
      ],
    );
    const orderRow = orderRes.rows[0];

    const insertedItems: OrderItemEntity[] = [];
    for (const item of resolvedItems) {
      const itemRes = await client.query<OrderItemRow>(
        `INSERT INTO order_items (order_id, menu_id, qty, price, note, status)
         VALUES ($1, $2, $3, $4, $5, 'antrian')
         RETURNING *`,
        [orderRow.id, item.menuId, item.qty, item.price, item.note],
      );
      insertedItems.push(
        this.mapItem({ ...itemRes.rows[0], menu_name: item.menuName }),
      );
    }

    return this.mapOrder(orderRow, insertedItems);
  }

  private async fetchItemsForOrders(
    orderIds: string[],
  ): Promise<Map<string, OrderItemEntity[]>> {
    const map = new Map<string, OrderItemEntity[]>();
    if (orderIds.length === 0) return map;

    const res = await this.db.query<OrderItemRow>(
      `SELECT oi.*, m.name AS menu_name
       FROM order_items oi
       LEFT JOIN menus m ON m.id = oi.menu_id
       WHERE oi.order_id = ANY($1::uuid[])
       ORDER BY oi.id ASC`,
      [orderIds],
    );
    for (const row of res.rows) {
      const list = map.get(row.order_id) ?? [];
      list.push(this.mapItem(row));
      map.set(row.order_id, list);
    }
    return map;
  }

  async createQrOrder(
    token: string,
    dto: CreateOrderDto,
  ): Promise<OrderEntity> {
    const tableId = await this.resolveTableIdByToken(token);

    return this.db.withTransaction(async (client) => {
      const order = await this.insertOrderWithItems(client, {
        tableId,
        source: 'qr',
        status: 'menunggu_pembayaran',
        dto,
        createdBy: null,
      });

      await client.query(
        "UPDATE tables SET status = 'menunggu_bayar' WHERE id = $1",
        [tableId],
      );

      this.eventsGateway.emitOrderCreated({
        orderId: order.id,
        tableId,
        source: 'qr',
        status: order.status,
        total: order.total,
      });

      return order;
    });
  }

  async listActiveQrOrders(token: string): Promise<OrderEntity[]> {
    const tableId = await this.resolveTableIdByToken(token);
    const res = await this.db.query<OrderRow>(
      `SELECT o.*, t.number AS table_number
       FROM orders o
       LEFT JOIN tables t ON t.id = o.table_id
       WHERE o.table_id = $1
         AND o.status IN ('menunggu_pembayaran', 'dibayar', 'antrian', 'diproses', 'siap')
       ORDER BY o.created_at DESC
       LIMIT 10`,
      [tableId],
    );
    const itemsMap = await this.fetchItemsForOrders(
      res.rows.map((row) => row.id),
    );
    return res.rows.map((row) =>
      this.mapOrder(row, itemsMap.get(row.id) ?? []),
    );
  }

  async getQrOrderStatus(token: string, orderId: string): Promise<OrderEntity> {
    const tableId = await this.resolveTableIdByToken(token);
    const res = await this.db.query<OrderRow>(
      `SELECT o.*, t.number AS table_number
       FROM orders o
       LEFT JOIN tables t ON t.id = o.table_id
       WHERE o.id = $1 AND o.table_id = $2`,
      [orderId, tableId],
    );
    let row = res.rows[0];
    if (!row) {
      throw new NotFoundException('Order tidak ditemukan');
    }

    if (
      row.status === 'menunggu_pembayaran' &&
      this.midtransService.isConfigured()
    ) {
      await this.syncPendingMidtransPayment(row.id);
      const refreshed = await this.db.query<OrderRow>(
        `SELECT o.*, t.number AS table_number
         FROM orders o
         LEFT JOIN tables t ON t.id = o.table_id
         WHERE o.id = $1 AND o.table_id = $2`,
        [orderId, tableId],
      );
      if (refreshed.rows[0]) {
        row = refreshed.rows[0];
      }
    }

    const itemsMap = await this.fetchItemsForOrders([row.id]);
    return this.mapOrder(row, itemsMap.get(row.id) ?? []);
  }

  private async syncPendingMidtransPayment(orderId: string): Promise<void> {
    const payRes = await this.db.query<PaymentRow>(
      `SELECT * FROM payments
       WHERE order_id = $1 AND method = 'qris' AND status = 'pending' AND gateway_ref IS NOT NULL
       ORDER BY created_at DESC
       LIMIT 1`,
      [orderId],
    );
    const pending = payRes.rows[0];
    if (!pending?.gateway_ref) {
      return;
    }

    const midtransStatus = await this.midtransService.getTransactionStatus(
      pending.gateway_ref,
    );
    const txStatus = midtransStatus?.transaction_status;
    if (!txStatus) {
      return;
    }

    if (
      txStatus === 'settlement' ||
      (txStatus === 'capture' && midtransStatus.fraud_status !== 'challenge')
    ) {
      await this.handleQrisWebhook({
        gatewayRef: pending.gateway_ref,
        status: 'paid',
      });
    } else if (txStatus === 'expire') {
      await this.db.withTransaction(async (client) => {
        await client.query(
          "UPDATE payments SET status = 'failed' WHERE id = $1",
          [pending.id],
        );
        const expired = await client.query<OrderRow>(
          `UPDATE orders
           SET status = 'kedaluwarsa'
           WHERE id = $1 AND status = 'menunggu_pembayaran'
           RETURNING *`,
          [orderId],
        );
        if (expired.rows[0]?.table_id) {
          await client.query(
            "UPDATE tables SET status = 'kosong' WHERE id = $1",
            [expired.rows[0].table_id],
          );
        }
      });
    } else if (txStatus === 'cancel' || txStatus === 'deny') {
      await this.handleQrisWebhook({
        gatewayRef: pending.gateway_ref,
        status: 'failed',
      });
    }
  }

  async initiateQrisPayment(token: string, orderId: string) {
    const order = await this.getQrOrderStatus(token, orderId);
    if (order.status !== 'menunggu_pembayaran') {
      throw new BadRequestException(
        `Order tidak dapat dibayar (status: ${order.status})`,
      );
    }

    const timeoutMinutes = Number(
      this.configService.get<number>('ORDER_PAYMENT_TIMEOUT_MINUTES', 15),
    );
    const gatewayRef = `QRIS-${randomUUID().slice(0, 12).toUpperCase()}`;

    const charge = await this.midtransService.createQrisCharge({
      gatewayRef,
      amount: order.total,
      timeoutMinutes,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
    });

    const paymentRes = await this.db.query<PaymentRow>(
      `INSERT INTO payments (order_id, method, amount, status, gateway_ref)
       VALUES ($1, 'qris', $2, 'pending', $3)
       RETURNING *`,
      [order.id, order.total, gatewayRef],
    );
    const payment = this.mapPayment(paymentRes.rows[0]);

    return {
      paymentId: payment.id,
      gatewayRef: payment.gatewayRef,
      amount: payment.amount,
      mode: charge.mode,
      isSandbox: charge.isSandbox,
      qrString: charge.qrString,
      qrCodeUrl: charge.qrCodeUrl,
      expiresAt: charge.expiresAt,
    };
  }

  async cancelQrOrder(token: string, orderId: string): Promise<OrderEntity> {
    const order = await this.getQrOrderStatus(token, orderId);
    if (order.status !== 'draft' && order.status !== 'menunggu_pembayaran') {
      throw new BadRequestException(
        'Order yang sudah dibayar tidak bisa dibatalkan oleh customer',
      );
    }

    return this.db.withTransaction(async (client) => {
      const updated = await client.query<OrderRow>(
        `UPDATE orders SET status = 'dibatalkan' WHERE id = $1 RETURNING *`,
        [order.id],
      );
      if (order.tableId) {
        await client.query(
          "UPDATE tables SET status = 'kosong' WHERE id = $1",
          [order.tableId],
        );
      }
      return this.mapOrder(updated.rows[0], order.items);
    });
  }

  async createPosOrder(
    dto: CreatePosOrderDto,
    staffUserId: string,
  ): Promise<OrderEntity> {
    return this.db.withTransaction(async (client) => {
      if (dto.tableId) {
        const tableCheck = await client.query(
          'SELECT id FROM tables WHERE id = $1 AND active = TRUE',
          [dto.tableId],
        );
        if (tableCheck.rowCount === 0) {
          throw new NotFoundException('Meja tidak ditemukan');
        }
      }

      const paidImmediately = Boolean(dto.paymentMethod);
      const order = await this.insertOrderWithItems(client, {
        tableId: dto.tableId ?? null,
        source: 'kasir',
        status: paidImmediately ? 'antrian' : 'menunggu_pembayaran',
        dto,
        createdBy: staffUserId,
        paidImmediately,
      });

      if (paidImmediately && dto.paymentMethod) {
        await client.query(
          `INSERT INTO payments (order_id, method, amount, status, paid_at)
           VALUES ($1, $2, $3, 'paid', NOW())`,
          [order.id, dto.paymentMethod, order.total],
        );
        await this.stockService.deductStockForOrder(
          client,
          order.id,
          staffUserId,
        );
      }

      if (dto.tableId) {
        await client.query('UPDATE tables SET status = $1 WHERE id = $2', [
          paidImmediately ? 'terisi' : 'menunggu_bayar',
          dto.tableId,
        ]);
      }

      this.eventsGateway.emitOrderCreated({
        orderId: order.id,
        tableId: dto.tableId ?? null,
        source: 'kasir',
        status: order.status,
        total: order.total,
      });

      return order;
    });
  }

  async findPendingPaymentOrders(): Promise<OrderEntity[]> {
    const res = await this.db.query<OrderRow>(
      `SELECT o.*, t.number AS table_number
       FROM orders o
       LEFT JOIN tables t ON t.id = o.table_id
       WHERE o.status = 'menunggu_pembayaran'
       ORDER BY o.created_at ASC`,
    );
    const itemsMap = await this.fetchItemsForOrders(
      res.rows.map((row) => row.id),
    );
    return res.rows.map((row) =>
      this.mapOrder(row, itemsMap.get(row.id) ?? []),
    );
  }

  async confirmCashierPayment(
    orderId: string,
    dto: ConfirmPaymentDto,
  ): Promise<OrderEntity> {
    return this.db.withTransaction(async (client) => {
      const orderRes = await client.query<OrderRow>(
        'SELECT * FROM orders WHERE id = $1 FOR UPDATE',
        [orderId],
      );
      const order = orderRes.rows[0];
      if (!order) {
        throw new NotFoundException('Order tidak ditemukan');
      }
      if (order.status !== 'menunggu_pembayaran') {
        throw new BadRequestException(
          `Order tidak dalam status menunggu pembayaran (${order.status})`,
        );
      }

      const method = dto.method ?? 'cash';
      const amount = dto.amount ?? Number(order.total);

      await client.query(
        `INSERT INTO payments (order_id, method, amount, status, paid_at)
         VALUES ($1, $2, $3, 'paid', NOW())`,
        [order.id, method, amount],
      );

      const updated = await client.query<OrderRow>(
        `UPDATE orders
         SET status = 'antrian', paid_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [order.id],
      );

      await this.stockService.deductStockForOrder(client, order.id);

      if (order.table_id) {
        await client.query(
          "UPDATE tables SET status = 'terisi' WHERE id = $1",
          [order.table_id],
        );
      }

      const mapped = this.mapOrder(updated.rows[0]);
      this.eventsGateway.emitOrderStatusChanged({
        orderId: mapped.id,
        status: mapped.status,
      });
      return mapped;
    });
  }

  async voidOrder(orderId: string): Promise<OrderEntity> {
    return this.db.withTransaction(async (client) => {
      const orderRes = await client.query<OrderRow>(
        'SELECT * FROM orders WHERE id = $1 FOR UPDATE',
        [orderId],
      );
      const order = orderRes.rows[0];
      if (!order) {
        throw new NotFoundException('Order tidak ditemukan');
      }
      if (order.status === 'dibatalkan' || order.status === 'refund') {
        throw new BadRequestException('Order sudah dibatalkan/di-refund');
      }

      const wasPaid = Boolean(order.paid_at);
      const nextStatus: OrderStatus = wasPaid ? 'refund' : 'dibatalkan';

      const updated = await client.query<OrderRow>(
        'UPDATE orders SET status = $1 WHERE id = $2 RETURNING *',
        [nextStatus, order.id],
      );

      if (wasPaid) {
        await client.query(
          "UPDATE payments SET status = 'refund' WHERE order_id = $1 AND status = 'paid'",
          [order.id],
        );
      }

      if (order.table_id) {
        await client.query(
          "UPDATE tables SET status = 'kosong' WHERE id = $1",
          [order.table_id],
        );
      }

      return this.mapOrder(updated.rows[0]);
    });
  }

  async handleQrisWebhook(dto: QrisWebhookDto) {
    return this.db.withTransaction(async (client) => {
      const payRes = await client.query<PaymentRow>(
        'SELECT * FROM payments WHERE gateway_ref = $1 FOR UPDATE',
        [dto.gatewayRef],
      );
      const payment = payRes.rows[0];
      if (!payment) {
        throw new NotFoundException('Pembayaran tidak ditemukan');
      }

      if (payment.status === 'paid') {
        return { status: 'already_paid', orderId: payment.order_id };
      }

      if (dto.status === 'failed') {
        await client.query(
          "UPDATE payments SET status = 'failed' WHERE id = $1",
          [payment.id],
        );
        return { status: 'failed', orderId: payment.order_id };
      }

      await client.query(
        "UPDATE payments SET status = 'paid', paid_at = NOW() WHERE id = $1",
        [payment.id],
      );

      const orderRes = await client.query<OrderRow>(
        `UPDATE orders
         SET status = 'antrian', paid_at = NOW()
         WHERE id = $1 AND status = 'menunggu_pembayaran'
         RETURNING *`,
        [payment.order_id],
      );

      const updatedOrder = orderRes.rows[0];
      if (updatedOrder) {
        await this.stockService.deductStockForOrder(client, updatedOrder.id);
      }
      if (updatedOrder?.table_id) {
        await client.query(
          "UPDATE tables SET status = 'terisi' WHERE id = $1",
          [updatedOrder.table_id],
        );
      }

      this.eventsGateway.emitOrderStatusChanged({
        orderId: payment.order_id,
        status: 'antrian',
      });

      return { status: 'paid', orderId: payment.order_id };
    });
  }

  async handleMidtransWebhook(dto: MidtransWebhookDto) {
    const isValid = this.midtransService.verifyNotificationSignature(dto);
    if (!isValid) {
      throw new UnauthorizedException('Signature Midtrans tidak valid');
    }

    const txStatus = dto.transaction_status;

    if (
      txStatus === 'settlement' ||
      (txStatus === 'capture' && dto.fraud_status !== 'challenge')
    ) {
      return this.handleQrisWebhook({
        gatewayRef: dto.order_id,
        status: 'paid',
      });
    }

    if (txStatus === 'expire') {
      return this.db.withTransaction(async (client) => {
        const payRes = await client.query<PaymentRow>(
          'SELECT * FROM payments WHERE gateway_ref = $1 FOR UPDATE',
          [dto.order_id],
        );
        const payment = payRes.rows[0];
        if (!payment) {
          throw new NotFoundException('Pembayaran tidak ditemukan');
        }
        await client.query(
          "UPDATE payments SET status = 'failed' WHERE id = $1",
          [payment.id],
        );
        const orderRes = await client.query<OrderRow>(
          `UPDATE orders
           SET status = 'kedaluwarsa'
           WHERE id = $1 AND status = 'menunggu_pembayaran'
           RETURNING *`,
          [payment.order_id],
        );
        const expiredOrder = orderRes.rows[0];
        if (expiredOrder?.table_id) {
          await client.query(
            "UPDATE tables SET status = 'kosong' WHERE id = $1",
            [expiredOrder.table_id],
          );
        }
        return { status: 'expired', orderId: payment.order_id };
      });
    }

    if (txStatus === 'cancel' || txStatus === 'deny') {
      return this.handleQrisWebhook({
        gatewayRef: dto.order_id,
        status: 'failed',
      });
    }

    if (txStatus === 'refund' || txStatus === 'partial_refund') {
      const payRes = await this.db.query<PaymentRow>(
        'SELECT * FROM payments WHERE gateway_ref = $1',
        [dto.order_id],
      );
      const payment = payRes.rows[0];
      if (!payment) {
        throw new NotFoundException('Pembayaran tidak ditemukan');
      }
      await this.voidOrder(payment.order_id);
      return { status: 'refund', orderId: payment.order_id };
    }

    return { status: txStatus, orderId: dto.order_id };
  }

  async findBaristaQueue(): Promise<OrderEntity[]> {
    const res = await this.db.query<OrderRow>(
      `SELECT o.*, t.number AS table_number
       FROM orders o
       LEFT JOIN tables t ON t.id = o.table_id
       WHERE o.status IN ('dibayar', 'antrian', 'diproses', 'siap')
       ORDER BY o.paid_at ASC NULLS LAST, o.created_at ASC`,
    );
    const itemsMap = await this.fetchItemsForOrders(
      res.rows.map((row) => row.id),
    );
    return res.rows.map((row) =>
      this.mapOrder(row, itemsMap.get(row.id) ?? []),
    );
  }

  async updateBaristaOrderStatus(
    orderId: string,
    nextStatus: 'diproses' | 'siap' | 'selesai',
  ): Promise<OrderEntity> {
    return this.db.withTransaction(async (client) => {
      const orderRes = await client.query<OrderRow>(
        'SELECT * FROM orders WHERE id = $1 FOR UPDATE',
        [orderId],
      );
      const order = orderRes.rows[0];
      if (!order) {
        throw new NotFoundException('Order tidak ditemukan');
      }

      const allowedFrom: Record<typeof nextStatus, OrderStatus[]> = {
        diproses: ['dibayar', 'antrian'],
        siap: ['diproses'],
        selesai: ['siap'],
      };

      if (!allowedFrom[nextStatus].includes(order.status)) {
        throw new BadRequestException(
          `Transisi status tidak valid: ${order.status} -> ${nextStatus}`,
        );
      }

      const completedSql =
        nextStatus === 'selesai' ? ', completed_at = NOW()' : '';
      const updated = await client.query<OrderRow>(
        `UPDATE orders SET status = $1${completedSql} WHERE id = $2 RETURNING *`,
        [nextStatus, order.id],
      );

      await client.query(
        'UPDATE order_items SET status = $1 WHERE order_id = $2',
        [nextStatus, order.id],
      );

      if (nextStatus === 'selesai' && order.table_id) {
        await client.query(
          "UPDATE tables SET status = 'selesai' WHERE id = $1",
          [order.table_id],
        );
      }

      const mapped = this.mapOrder(updated.rows[0]);
      this.eventsGateway.emitOrderStatusChanged({
        orderId: mapped.id,
        status: mapped.status,
      });
      return mapped;
    });
  }
}
