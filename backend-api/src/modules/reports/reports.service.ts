import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class ReportsService {
  constructor(private readonly db: DatabaseService) {}

  async getDailyReport(date?: string) {
    const targetDate =
      date && /^\d{4}-\d{2}-\d{2}$/.test(date)
        ? date
        : new Date().toISOString().slice(0, 10);

    const [revenueRes, paymentBreakdownRes, topMenusRes, expenseRes, cashRes] =
      await Promise.all([
        this.db.query<{
          order_count: string;
          gross_revenue: string;
        }>(
          `SELECT COUNT(*) AS order_count,
                  COALESCE(SUM(total), 0) AS gross_revenue
           FROM orders
           WHERE paid_at IS NOT NULL
             AND status NOT IN ('dibatalkan', 'kedaluwarsa', 'refund')
             AND (paid_at AT TIME ZONE 'Asia/Jakarta')::date = $1::date`,
          [targetDate],
        ),
        this.db.query<{ method: string; total: string; count: string }>(
          `SELECT method, COUNT(*) AS count, COALESCE(SUM(amount), 0) AS total
           FROM payments
           WHERE status = 'paid'
             AND (paid_at AT TIME ZONE 'Asia/Jakarta')::date = $1::date
           GROUP BY method`,
          [targetDate],
        ),
        this.db.query<{
          menu_id: string;
          menu_name: string;
          qty_sold: string;
          revenue: string;
        }>(
          `SELECT oi.menu_id, COALESCE(m.name, 'Menu') AS menu_name,
                  SUM(oi.qty) AS qty_sold,
                  SUM(oi.qty * oi.price) AS revenue
           FROM order_items oi
           INNER JOIN orders o ON o.id = oi.order_id
           LEFT JOIN menus m ON m.id = oi.menu_id
           WHERE o.paid_at IS NOT NULL
             AND o.status NOT IN ('dibatalkan', 'kedaluwarsa', 'refund')
             AND (o.paid_at AT TIME ZONE 'Asia/Jakarta')::date = $1::date
           GROUP BY oi.menu_id, m.name
           ORDER BY qty_sold DESC
           LIMIT 5`,
          [targetDate],
        ),
        this.db.query<{ total: string }>(
          `SELECT COALESCE(SUM(amount), 0) AS total
           FROM expenses
           WHERE (created_at AT TIME ZONE 'Asia/Jakarta')::date = $1::date`,
          [targetDate],
        ),
        this.db.query<{ total_diff: string; session_count: string }>(
          `SELECT COUNT(*) AS session_count, COALESCE(SUM(diff), 0) AS total_diff
           FROM cash_sessions
           WHERE closed_at IS NOT NULL
             AND (closed_at AT TIME ZONE 'Asia/Jakarta')::date = $1::date`,
          [targetDate],
        ),
      ]);

    const grossRevenue = Number(revenueRes.rows[0]?.gross_revenue ?? 0);
    const totalExpenses = Number(expenseRes.rows[0]?.total ?? 0);

    return {
      date: targetDate,
      transactions: Number(revenueRes.rows[0]?.order_count ?? 0),
      grossRevenue,
      totalExpenses,
      netRevenue: grossRevenue - totalExpenses,
      cashDiffTotal: Number(cashRes.rows[0]?.total_diff ?? 0),
      closedSessions: Number(cashRes.rows[0]?.session_count ?? 0),
      paymentsByMethod: paymentBreakdownRes.rows.map((r) => ({
        method: r.method,
        count: Number(r.count),
        total: Number(r.total),
      })),
      topMenus: topMenusRes.rows.map((r) => ({
        menuId: r.menu_id,
        name: r.menu_name,
        qtySold: Number(r.qty_sold),
        revenue: Number(r.revenue),
      })),
    };
  }

  async getShiftReport(shiftId: string) {
    const shiftRes = await this.db.query<{
      id: string;
      date: string;
      type: string;
      start_time: string;
      end_time: string;
    }>(
      `SELECT id, to_char(date, 'YYYY-MM-DD') AS date, type,
              start_time::text, end_time::text
       FROM shifts WHERE id = $1`,
      [shiftId],
    );
    const shift = shiftRes.rows[0];
    if (!shift) {
      throw new NotFoundException('Shift tidak ditemukan');
    }

    const sessionsRes = await this.db.query<{
      id: string;
      opening_cash: string;
      closing_cash: string;
      expected_cash: string;
      diff: string;
      opened_at: Date;
      closed_at: Date | null;
    }>(
      'SELECT * FROM cash_sessions WHERE shift_id = $1 ORDER BY opened_at ASC',
      [shiftId],
    );

    const salesRes = await this.db.query<{
      order_count: string;
      gross_revenue: string;
    }>(
      `SELECT COUNT(*) AS order_count, COALESCE(SUM(total), 0) AS gross_revenue
       FROM orders
       WHERE paid_at IS NOT NULL
         AND status NOT IN ('dibatalkan', 'kedaluwarsa', 'refund')
         AND (paid_at AT TIME ZONE 'Asia/Jakarta')::date = $1::date
         AND (paid_at AT TIME ZONE 'Asia/Jakarta')::time BETWEEN $2::time AND $3::time`,
      [shift.date, shift.start_time, shift.end_time],
    );

    return {
      shift: {
        id: shift.id,
        date: shift.date,
        type: shift.type,
        startTime: shift.start_time,
        endTime: shift.end_time,
      },
      transactions: Number(salesRes.rows[0]?.order_count ?? 0),
      grossRevenue: Number(salesRes.rows[0]?.gross_revenue ?? 0),
      cashSessions: sessionsRes.rows.map((s) => ({
        id: s.id,
        openingCash: Number(s.opening_cash),
        closingCash: Number(s.closing_cash),
        expectedCash: Number(s.expected_cash),
        diff: Number(s.diff),
        openedAt: s.opened_at,
        closedAt: s.closed_at,
      })),
    };
  }
}
