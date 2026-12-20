import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import {
  CloseCashSessionDto,
  CreateExpenseDto,
  OpenCashSessionDto,
} from './dto/cash.dto';

interface CashSessionRow {
  id: string;
  user_id: string | null;
  shift_id: string | null;
  opening_cash: string;
  closing_cash: string;
  expected_cash: string;
  diff: string;
  opened_at: Date;
  closed_at: Date | null;
}

interface ExpenseRow {
  id: string;
  category: string | null;
  amount: string;
  note: string | null;
  created_by: string | null;
  created_at: Date;
}

@Injectable()
export class CashService {
  constructor(private readonly db: DatabaseService) {}

  private mapSession(row: CashSessionRow) {
    return {
      id: row.id,
      userId: row.user_id,
      shiftId: row.shift_id,
      openingCash: Number(row.opening_cash),
      closingCash: Number(row.closing_cash),
      expectedCash: Number(row.expected_cash),
      diff: Number(row.diff),
      openedAt: row.opened_at,
      closedAt: row.closed_at,
    };
  }

  private mapExpense(row: ExpenseRow) {
    return {
      id: row.id,
      category: row.category,
      amount: Number(row.amount),
      note: row.note,
      createdBy: row.created_by,
      createdAt: row.created_at,
    };
  }

  async getCurrentOpenSession(userId: string) {
    const res = await this.db.query<CashSessionRow>(
      `SELECT * FROM cash_sessions
       WHERE user_id = $1 AND closed_at IS NULL
       ORDER BY opened_at DESC
       LIMIT 1`,
      [userId],
    );
    return res.rows[0] ? this.mapSession(res.rows[0]) : null;
  }

  async openSession(userId: string, dto: OpenCashSessionDto) {
    const existing = await this.getCurrentOpenSession(userId);
    if (existing) {
      throw new BadRequestException(
        'Masih ada sesi kasir yang terbuka untuk akun ini',
      );
    }

    const res = await this.db.query<CashSessionRow>(
      `INSERT INTO cash_sessions (user_id, shift_id, opening_cash)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [userId, dto.shiftId ?? null, dto.openingCash],
    );
    return this.mapSession(res.rows[0]);
  }

  async closeSession(sessionId: string, dto: CloseCashSessionDto) {
    return this.db.withTransaction(async (client) => {
      const sessionRes = await client.query<CashSessionRow>(
        'SELECT * FROM cash_sessions WHERE id = $1 FOR UPDATE',
        [sessionId],
      );
      const session = sessionRes.rows[0];
      if (!session) {
        throw new NotFoundException('Sesi kasir tidak ditemukan');
      }
      if (session.closed_at) {
        throw new BadRequestException('Sesi kasir sudah ditutup');
      }

      const cashSalesRes = await client.query<{ total: string }>(
        `SELECT COALESCE(SUM(amount), 0) AS total
         FROM payments
         WHERE method = 'cash' AND status = 'paid' AND paid_at >= $1`,
        [session.opened_at],
      );
      const expenseRes = await client.query<{ total: string }>(
        `SELECT COALESCE(SUM(amount), 0) AS total
         FROM expenses
         WHERE created_at >= $1`,
        [session.opened_at],
      );

      const openingCash = Number(session.opening_cash);
      const cashSales = Number(cashSalesRes.rows[0]?.total ?? 0);
      const expenses = Number(expenseRes.rows[0]?.total ?? 0);
      const expected = openingCash + cashSales - expenses;
      const actual = dto.closingCash;
      const diff = actual - expected;

      const updated = await client.query<CashSessionRow>(
        `UPDATE cash_sessions
         SET closing_cash = $1, expected_cash = $2, diff = $3, closed_at = NOW()
         WHERE id = $4
         RETURNING *`,
        [actual, expected, diff, sessionId],
      );

      return {
        ...this.mapSession(updated.rows[0]),
        expected,
        actual,
        diff,
      };
    });
  }

  async listExpenses(limit = 50) {
    const res = await this.db.query<ExpenseRow>(
      'SELECT * FROM expenses ORDER BY created_at DESC LIMIT $1',
      [limit],
    );
    return res.rows.map((r) => this.mapExpense(r));
  }

  async createExpense(userId: string, dto: CreateExpenseDto) {
    const res = await this.db.query<ExpenseRow>(
      `INSERT INTO expenses (category, amount, note, created_by)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [dto.category, dto.amount, dto.note ?? null, userId],
    );
    return this.mapExpense(res.rows[0]);
  }
}
