import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import {
  AssignShiftDto,
  ClockInDto,
  ClockOutDto,
  CreateShiftDto,
} from './dto/shift.dto';

interface ShiftRow {
  id: string;
  date: string;
  type: 'pagi' | 'malam';
  slot_count: number;
  start_time: string;
  end_time: string;
  created_at: Date;
}

interface AssignmentRow {
  shift_id: string;
  user_id: string;
  user_name: string;
  user_role: string;
  assigned_at: Date;
}

interface AttendanceRow {
  id: string;
  user_id: string;
  shift_id: string | null;
  clock_in: Date | null;
  clock_out: Date | null;
  late_minutes: number;
  overtime_minutes: number;
  note: string | null;
  created_at: Date;
}

@Injectable()
export class ShiftsService {
  constructor(private readonly db: DatabaseService) {}

  async listShifts(month?: string) {
    const params: unknown[] = [];
    let where = '';
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      where = `WHERE to_char(date, 'YYYY-MM') = $1`;
      params.push(month);
    }

    const res = await this.db.query<ShiftRow>(
      `SELECT id, to_char(date, 'YYYY-MM-DD') AS date, type, slot_count,
              start_time::text, end_time::text, created_at
       FROM shifts
       ${where}
       ORDER BY date ASC, type ASC`,
      params,
    );

    const shiftIds = res.rows.map((r) => r.id);
    const assignMap = new Map<
      string,
      { userId: string; name: string; role: string }[]
    >();

    if (shiftIds.length > 0) {
      const assignRes = await this.db.query<AssignmentRow>(
        `SELECT sa.shift_id, sa.user_id, u.name AS user_name, u.role AS user_role, sa.assigned_at
         FROM shift_assignments sa
         INNER JOIN users u ON u.id = sa.user_id
         WHERE sa.shift_id = ANY($1::uuid[])
         ORDER BY sa.assigned_at ASC`,
        [shiftIds],
      );
      for (const a of assignRes.rows) {
        const list = assignMap.get(a.shift_id) ?? [];
        list.push({ userId: a.user_id, name: a.user_name, role: a.user_role });
        assignMap.set(a.shift_id, list);
      }
    }

    return res.rows.map((r) => ({
      id: r.id,
      date: r.date,
      type: r.type,
      slotCount: r.slot_count,
      startTime: r.start_time,
      endTime: r.end_time,
      assignments: assignMap.get(r.id) ?? [],
    }));
  }

  async createShift(dto: CreateShiftDto) {
    try {
      const res = await this.db.query<ShiftRow>(
        `INSERT INTO shifts (date, type, slot_count, start_time, end_time)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, to_char(date, 'YYYY-MM-DD') AS date, type, slot_count,
                   start_time::text, end_time::text, created_at`,
        [
          dto.date.slice(0, 10),
          dto.type,
          dto.slotCount ?? 2,
          dto.startTime,
          dto.endTime,
        ],
      );
      const r = res.rows[0];
      return {
        id: r.id,
        date: r.date,
        type: r.type,
        slotCount: r.slot_count,
        startTime: r.start_time,
        endTime: r.end_time,
        assignments: [],
      };
    } catch (error: unknown) {
      const pgErr = error as { code?: string };
      if (pgErr.code === '23505') {
        throw new ConflictException(
          'Shift untuk tanggal dan tipe tersebut sudah ada',
        );
      }
      throw error;
    }
  }

  async assignUser(shiftId: string, dto: AssignShiftDto) {
    return this.db.withTransaction(async (client) => {
      const shiftRes = await client.query<{ slot_count: number }>(
        'SELECT slot_count FROM shifts WHERE id = $1 FOR UPDATE',
        [shiftId],
      );
      if (!shiftRes.rows[0]) {
        throw new NotFoundException('Shift tidak ditemukan');
      }

      const countRes = await client.query<{ count: string }>(
        'SELECT COUNT(*) AS count FROM shift_assignments WHERE shift_id = $1',
        [shiftId],
      );
      if (Number(countRes.rows[0].count) >= shiftRes.rows[0].slot_count) {
        throw new BadRequestException('Slot shift sudah penuh');
      }

      try {
        await client.query(
          'INSERT INTO shift_assignments (shift_id, user_id) VALUES ($1, $2)',
          [shiftId, dto.userId],
        );
      } catch (error: unknown) {
        const pgErr = error as { code?: string };
        if (pgErr.code === '23505') {
          throw new ConflictException('Karyawan sudah terdaftar di shift ini');
        }
        throw error;
      }

      return { shiftId, userId: dto.userId, assigned: true };
    });
  }

  async clockIn(userId: string, dto: ClockInDto) {
    const openRes = await this.db.query<AttendanceRow>(
      `SELECT * FROM attendance
       WHERE user_id = $1 AND clock_out IS NULL
       ORDER BY clock_in DESC LIMIT 1`,
      [userId],
    );
    if (openRes.rows[0]) {
      throw new BadRequestException('Anda sudah clock-in dan belum clock-out');
    }

    const res = await this.db.query<AttendanceRow>(
      `INSERT INTO attendance (user_id, shift_id, clock_in, note)
       VALUES ($1, $2, NOW(), $3)
       RETURNING *`,
      [userId, dto.shiftId ?? null, dto.note ?? null],
    );
    const r = res.rows[0];
    return {
      id: r.id,
      userId: r.user_id,
      shiftId: r.shift_id,
      clockIn: r.clock_in,
      clockOut: r.clock_out,
      lateMinutes: r.late_minutes,
      overtimeMinutes: r.overtime_minutes,
      note: r.note,
    };
  }

  async clockOut(userId: string, dto: ClockOutDto) {
    const openRes = await this.db.query<AttendanceRow>(
      `SELECT * FROM attendance
       WHERE user_id = $1 AND clock_out IS NULL
       ORDER BY clock_in DESC LIMIT 1`,
      [userId],
    );
    const open = openRes.rows[0];
    if (!open) {
      throw new BadRequestException('Tidak ada sesi clock-in yang aktif');
    }

    const res = await this.db.query<AttendanceRow>(
      `UPDATE attendance
       SET clock_out = NOW(), note = COALESCE($1, note)
       WHERE id = $2
       RETURNING *`,
      [dto.note ?? null, open.id],
    );
    const r = res.rows[0];
    return {
      id: r.id,
      userId: r.user_id,
      shiftId: r.shift_id,
      clockIn: r.clock_in,
      clockOut: r.clock_out,
      lateMinutes: r.late_minutes,
      overtimeMinutes: r.overtime_minutes,
      note: r.note,
    };
  }
}
