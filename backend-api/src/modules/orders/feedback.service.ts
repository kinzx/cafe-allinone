import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { DatabaseService } from '../../database/database.service';

export class CreateOrderFeedbackDto {
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comment?: string;
}

interface FeedbackRow {
  id: string;
  order_id: string;
  table_id: string | null;
  table_number?: number | null;
  customer_name: string | null;
  rating: number;
  comment: string | null;
  created_at: Date;
}

@Injectable()
export class FeedbackService {
  constructor(private readonly db: DatabaseService) {}

  private mapRow(row: FeedbackRow) {
    return {
      id: row.id,
      orderId: row.order_id,
      tableId: row.table_id,
      tableNumber: row.table_number ?? null,
      customerName: row.customer_name,
      rating: Number(row.rating),
      comment: row.comment,
      createdAt: row.created_at,
    };
  }

  private async verifyOrderForToken(token: string, orderId: string) {
    const res = await this.db.query<{
      id: string;
      table_id: string | null;
      customer_name: string | null;
      status: string;
    }>(
      `SELECT o.id, o.table_id, o.customer_name, o.status
       FROM orders o
       INNER JOIN qr_codes q ON q.table_id = o.table_id
       WHERE o.id = $1 AND q.token = $2 AND q.active = TRUE
       LIMIT 1`,
      [orderId, token],
    );
    const order = res.rows[0];
    if (!order) {
      throw new NotFoundException('Pesanan tidak ditemukan untuk meja ini');
    }
    return order;
  }

  async getOrderFeedback(token: string, orderId: string) {
    await this.verifyOrderForToken(token, orderId);
    const res = await this.db.query<FeedbackRow>(
      `SELECT f.id, f.order_id, f.table_id, t.number AS table_number,
              f.customer_name, f.rating, f.comment, f.created_at
       FROM order_feedback f
       LEFT JOIN tables t ON t.id = f.table_id
       WHERE f.order_id = $1
       LIMIT 1`,
      [orderId],
    );
    return res.rows[0] ? this.mapRow(res.rows[0]) : null;
  }

  async submitFeedback(
    token: string,
    orderId: string,
    dto: CreateOrderFeedbackDto,
  ) {
    const order = await this.verifyOrderForToken(token, orderId);
    if (order.status !== 'selesai') {
      throw new BadRequestException(
        'Kritik & saran hanya dapat dikirim setelah pesanan selesai diberikan',
      );
    }

    try {
      const res = await this.db.query<FeedbackRow>(
        `INSERT INTO order_feedback (order_id, table_id, customer_name, rating, comment)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, order_id, table_id, customer_name, rating, comment, created_at`,
        [
          order.id,
          order.table_id,
          order.customer_name,
          dto.rating,
          dto.comment?.trim() || null,
        ],
      );
      return this.mapRow(res.rows[0]);
    } catch (error: unknown) {
      const pgErr = error as { code?: string };
      if (pgErr.code === '23505') {
        throw new ConflictException(
          'Kritik & saran untuk pesanan ini sudah dikirim',
        );
      }
      throw error;
    }
  }

  async listAll(limit = 100) {
    const safeLimit = Math.min(Math.max(limit, 1), 200);
    const [itemsRes, statsRes, distRes] = await Promise.all([
      this.db.query<FeedbackRow>(
        `SELECT f.id, f.order_id, f.table_id, t.number AS table_number,
                f.customer_name, f.rating, f.comment, f.created_at
         FROM order_feedback f
         LEFT JOIN tables t ON t.id = f.table_id
         ORDER BY f.created_at DESC
         LIMIT $1`,
        [safeLimit],
      ),
      this.db.query<{ total: string; avg_rating: string | null }>(
        `SELECT COUNT(*) AS total, ROUND(AVG(rating)::numeric, 2) AS avg_rating
         FROM order_feedback`,
      ),
      this.db.query<{ rating: number; count: string }>(
        `SELECT rating, COUNT(*) AS count
         FROM order_feedback
         GROUP BY rating
         ORDER BY rating DESC`,
      ),
    ]);

    const breakdown: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const row of distRes.rows) {
      breakdown[Number(row.rating)] = Number(row.count);
    }

    return {
      total: Number(statsRes.rows[0]?.total ?? 0),
      averageRating: Number(statsRes.rows[0]?.avg_rating ?? 0),
      breakdown,
      items: itemsRes.rows.map((r) => this.mapRow(r)),
    };
  }
}
