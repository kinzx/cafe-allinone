import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import {
  AssignShiftDto,
  ClockInDto,
  ClockOutDto,
  CreateShiftDto,
  CreateShiftRequestDto,
  UpdateAttendanceQrConfigDto,
  UpdateShiftRequestStatusDto,
  UpdateShiftWindowDto,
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
  clock_in_lat?: number | null;
  clock_in_lng?: number | null;
  clock_in_distance_m?: number | null;
  clock_out_lat?: number | null;
  clock_out_lng?: number | null;
  clock_out_distance_m?: number | null;
  qr_verified?: boolean;
  created_at: Date;
}

interface AttendanceSettingsRow {
  id: number;
  cafe_lat: number | null;
  cafe_lng: number | null;
  radius_meters: number;
  qr_token: string;
  require_qr_gps: boolean;
  updated_at: Date;
}

function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

interface ShiftWindowRow {
  month: string;
  mode: 'auto' | 'open' | 'closed';
  open_at: Date | null;
  close_at: Date | null;
  updated_by: string | null;
  updated_at: Date;
}

interface AttendanceListRow extends AttendanceRow {
  user_name: string;
  user_role: string;
  shift_date: string | null;
  shift_type: 'pagi' | 'malam' | null;
}

interface ShiftRequestRow {
  id: string;
  user_id: string;
  user_name?: string;
  user_role?: string;
  date: string;
  shift_type: 'pagi' | 'malam' | 'libur';
  status: 'pending' | 'approved' | 'rejected';
  note: string | null;
  reviewed_by: string | null;
  reviewed_at: Date | null;
  created_at: Date;
  updated_at: Date;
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
      const defaultSlots = dto.type === 'pagi' ? 1 : 2;
      const res = await this.db.query<ShiftRow>(
        `INSERT INTO shifts (date, type, slot_count, start_time, end_time)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, to_char(date, 'YYYY-MM-DD') AS date, type, slot_count,
                   start_time::text, end_time::text, created_at`,
        [
          dto.date.slice(0, 10),
          dto.type,
          dto.slotCount ?? defaultSlots,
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

  private async ensureAttendanceSettings(): Promise<AttendanceSettingsRow> {
    await this.db.query(
      `INSERT INTO attendance_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING`,
    );
    const res = await this.db.query<AttendanceSettingsRow>(
      `SELECT id, cafe_lat, cafe_lng, radius_meters, qr_token, require_qr_gps, updated_at
       FROM attendance_settings WHERE id = 1`,
    );
    return res.rows[0];
  }

  async getAttendanceQrConfig() {
    const s = await this.ensureAttendanceSettings();
    return {
      cafeLat: s.cafe_lat !== null ? Number(s.cafe_lat) : null,
      cafeLng: s.cafe_lng !== null ? Number(s.cafe_lng) : null,
      radiusMeters: Number(s.radius_meters),
      qrToken: s.qr_token,
      requireQrGps: Boolean(s.require_qr_gps),
      updatedAt: s.updated_at,
    };
  }

  async updateAttendanceQrConfig(dto: UpdateAttendanceQrConfigDto) {
    const existing = await this.ensureAttendanceSettings();
    const cafeLat = dto.cafeLat !== undefined ? dto.cafeLat : existing.cafe_lat;
    const cafeLng = dto.cafeLng !== undefined ? dto.cafeLng : existing.cafe_lng;
    const radiusMeters = dto.radiusMeters ?? existing.radius_meters;
    const requireQrGps = dto.requireQrGps ?? existing.require_qr_gps;

    const res = await this.db.query<AttendanceSettingsRow>(
      `UPDATE attendance_settings
       SET cafe_lat = $1, cafe_lng = $2, radius_meters = $3,
           require_qr_gps = $4, updated_at = NOW()
       WHERE id = 1
       RETURNING id, cafe_lat, cafe_lng, radius_meters, qr_token, require_qr_gps, updated_at`,
      [cafeLat, cafeLng, radiusMeters, requireQrGps],
    );
    const s = res.rows[0];
    return {
      cafeLat: s.cafe_lat !== null ? Number(s.cafe_lat) : null,
      cafeLng: s.cafe_lng !== null ? Number(s.cafe_lng) : null,
      radiusMeters: Number(s.radius_meters),
      qrToken: s.qr_token,
      requireQrGps: Boolean(s.require_qr_gps),
      updatedAt: s.updated_at,
    };
  }

  async regenerateAttendanceQrToken() {
    await this.ensureAttendanceSettings();
    const res = await this.db.query<AttendanceSettingsRow>(
      `UPDATE attendance_settings
       SET qr_token = encode(gen_random_bytes(16), 'hex'), updated_at = NOW()
       WHERE id = 1
       RETURNING id, cafe_lat, cafe_lng, radius_meters, qr_token, require_qr_gps, updated_at`,
    );
    const s = res.rows[0];
    return {
      cafeLat: s.cafe_lat !== null ? Number(s.cafe_lat) : null,
      cafeLng: s.cafe_lng !== null ? Number(s.cafe_lng) : null,
      radiusMeters: Number(s.radius_meters),
      qrToken: s.qr_token,
      requireQrGps: Boolean(s.require_qr_gps),
      updatedAt: s.updated_at,
    };
  }

  private async verifyQrAndGps(
    payload: { qrToken?: string; latitude?: number; longitude?: number },
    isManagerOrOwner: boolean,
  ): Promise<{
    qrVerified: boolean;
    distanceMeters: number | null;
    lat: number | null;
    lng: number | null;
  }> {
    const providedAny =
      payload.qrToken !== undefined ||
      payload.latitude !== undefined ||
      payload.longitude !== undefined;

    if (!providedAny && isManagerOrOwner) {
      return { qrVerified: false, distanceMeters: null, lat: null, lng: null };
    }

    const settings = await this.ensureAttendanceSettings();
    const mustVerify = providedAny || settings.require_qr_gps;
    if (!mustVerify) {
      return { qrVerified: false, distanceMeters: null, lat: null, lng: null };
    }

    if (!payload.qrToken || payload.qrToken.trim() !== settings.qr_token) {
      throw new BadRequestException(
        'QR presensi tidak valid atau sudah diperbarui. Scan QR terbaru di cafe.',
      );
    }

    const hasCafeGps = settings.cafe_lat !== null && settings.cafe_lng !== null;
    let distanceMeters: number | null = null;
    const lat = payload.latitude ?? null;
    const lng = payload.longitude ?? null;

    if (hasCafeGps) {
      if (lat === null || lng === null) {
        throw new BadRequestException(
          'Lokasi GPS wajib diaktifkan untuk melakukan presensi.',
        );
      }
      distanceMeters = haversineMeters(
        lat,
        lng,
        Number(settings.cafe_lat),
        Number(settings.cafe_lng),
      );
      if (distanceMeters > settings.radius_meters) {
        throw new BadRequestException(
          `Anda berada di luar area cafe (${distanceMeters} m, maks ${settings.radius_meters} m).`,
        );
      }
    }

    return { qrVerified: true, distanceMeters, lat, lng };
  }

  async clockIn(userId: string, dto: ClockInDto, isManagerOrOwner = false) {
    const openRes = await this.db.query<AttendanceRow>(
      `SELECT * FROM attendance
       WHERE user_id = $1 AND clock_out IS NULL
       ORDER BY clock_in DESC LIMIT 1`,
      [userId],
    );
    if (openRes.rows[0]) {
      throw new BadRequestException('Anda sudah clock-in dan belum clock-out');
    }

    const verification = await this.verifyQrAndGps(dto, isManagerOrOwner);

    let shiftId = dto.shiftId ?? null;
    if (!shiftId) {
      const todayShiftRes = await this.db.query<{ shift_id: string }>(
        `SELECT sa.shift_id
         FROM shift_assignments sa
         INNER JOIN shifts s ON s.id = sa.shift_id
         WHERE sa.user_id = $1 AND s.date = CURRENT_DATE
         ORDER BY s.type ASC
         LIMIT 1`,
        [userId],
      );
      shiftId = todayShiftRes.rows[0]?.shift_id ?? null;
    }

    const res = await this.db.query<AttendanceRow>(
      `INSERT INTO attendance (
         user_id, shift_id, clock_in, note,
         clock_in_lat, clock_in_lng, clock_in_distance_m, qr_verified
       )
       VALUES ($1, $2, NOW(), $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        userId,
        shiftId,
        dto.note ?? null,
        verification.lat,
        verification.lng,
        verification.distanceMeters,
        verification.qrVerified,
      ],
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
      distanceMeters: r.clock_in_distance_m ?? null,
      qrVerified: Boolean(r.qr_verified),
    };
  }

  async listAttendance(month?: string) {
    const params: unknown[] = [];
    let where = '';
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      where = `WHERE to_char(COALESCE(a.clock_in, a.created_at), 'YYYY-MM') = $1`;
      params.push(month);
    }

    const res = await this.db.query<AttendanceListRow>(
      `SELECT a.*, u.name AS user_name, u.role AS user_role,
              to_char(s.date, 'YYYY-MM-DD') AS shift_date, s.type AS shift_type
       FROM attendance a
       INNER JOIN users u ON u.id = a.user_id
       LEFT JOIN shifts s ON s.id = a.shift_id
       ${where}
       ORDER BY COALESCE(a.clock_in, a.created_at) DESC
       LIMIT 200`,
      params,
    );

    return res.rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      userName: r.user_name,
      userRole: r.user_role,
      shiftId: r.shift_id,
      shiftDate: r.shift_date,
      shiftType: r.shift_type,
      clockIn: r.clock_in,
      clockOut: r.clock_out,
      lateMinutes: r.late_minutes,
      overtimeMinutes: r.overtime_minutes,
      note: r.note,
    }));
  }

  async clockOut(userId: string, dto: ClockOutDto, isManagerOrOwner = false) {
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

    const verification = await this.verifyQrAndGps(dto, isManagerOrOwner);

    const res = await this.db.query<AttendanceRow>(
      `UPDATE attendance
       SET clock_out = NOW(),
           note = COALESCE($1, note),
           clock_out_lat = COALESCE($3, clock_out_lat),
           clock_out_lng = COALESCE($4, clock_out_lng),
           clock_out_distance_m = COALESCE($5, clock_out_distance_m),
           qr_verified = qr_verified OR $6
       WHERE id = $2
       RETURNING *`,
      [
        dto.note ?? null,
        open.id,
        verification.lat,
        verification.lng,
        verification.distanceMeters,
        verification.qrVerified,
      ],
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
      distanceMeters: r.clock_out_distance_m ?? null,
      qrVerified: Boolean(r.qr_verified),
    };
  }

  async getCurrentAttendance(userId: string) {
    const res = await this.db.query<AttendanceRow>(
      `SELECT * FROM attendance
       WHERE user_id = $1 AND clock_out IS NULL
       ORDER BY clock_in DESC LIMIT 1`,
      [userId],
    );
    const r = res.rows[0];
    if (!r) return null;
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

  async listMyShifts(userId: string, month?: string) {
    const params: unknown[] = [userId];
    let monthFilter = '';
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      monthFilter = `AND to_char(s.date, 'YYYY-MM') = $2`;
      params.push(month);
    }

    const res = await this.db.query<ShiftRow>(
      `SELECT s.id, to_char(s.date, 'YYYY-MM-DD') AS date, s.type, s.slot_count,
              s.start_time::text, s.end_time::text, s.created_at
       FROM shifts s
       INNER JOIN shift_assignments sa ON sa.shift_id = s.id
       WHERE sa.user_id = $1 ${monthFilter}
       ORDER BY s.date ASC, s.type ASC`,
      params,
    );

    return res.rows.map((r) => ({
      id: r.id,
      date: r.date,
      type: r.type,
      slotCount: r.slot_count,
      startTime: r.start_time,
      endTime: r.end_time,
    }));
  }

  async listShiftRequests(userId: string, isManager: boolean, month?: string) {
    const params: unknown[] = [];
    const conditions: string[] = [];

    if (!isManager) {
      params.push(userId);
      conditions.push(`sr.user_id = $${params.length}`);
    }
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      params.push(month);
      conditions.push(`to_char(sr.date, 'YYYY-MM') = $${params.length}`);
    }

    const where =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const res = await this.db.query<ShiftRequestRow>(
      `SELECT sr.id, sr.user_id, u.name AS user_name, u.role AS user_role,
              to_char(sr.date, 'YYYY-MM-DD') AS date, sr.shift_type, sr.status,
              sr.note, sr.reviewed_by, sr.reviewed_at, sr.created_at, sr.updated_at
       FROM shift_requests sr
       INNER JOIN users u ON u.id = sr.user_id
       ${where}
       ORDER BY sr.date ASC, sr.created_at DESC`,
      params,
    );

    return res.rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      userName: r.user_name ?? null,
      userRole: r.user_role ?? null,
      date: r.date,
      shiftType: r.shift_type,
      status: r.status,
      note: r.note,
      reviewedBy: r.reviewed_by,
      reviewedAt: r.reviewed_at,
      createdAt: r.created_at,
    }));
  }

  private getTodayWib(): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  }

  private getCurrentMonthWib(): string {
    return this.getTodayWib().slice(0, 7);
  }

  private getNextMonthWib(): string {
    const [y, m] = this.getCurrentMonthWib().split('-').map(Number);
    const next = new Date(Date.UTC(y, m, 1));
    return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}`;
  }

  private getMaxSlots(type: 'pagi' | 'malam'): number {
    return type === 'pagi' ? 1 : 2;
  }

  private resolveMonth(month?: string): string {
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      return month;
    }
    return this.getNextMonthWib();
  }

  async getShiftWindow(month?: string) {
    const targetMonth = this.resolveMonth(month);
    const currentMonth = this.getCurrentMonthWib();
    const recommendedMonth = this.getNextMonthWib();

    const openRowsRes = await this.db.query<ShiftWindowRow>(
      `SELECT month, mode, open_at, close_at, updated_by, updated_at
       FROM shift_schedule_windows
       WHERE month >= $1 AND mode IN ('open', 'auto')`,
      [currentMonth],
    );
    const now = new Date();
    const openMonths = openRowsRes.rows
      .filter((r) => {
        if (r.mode === 'open') return true;
        if (!r.open_at) return false;
        const o = new Date(r.open_at);
        const c = r.close_at ? new Date(r.close_at) : null;
        return now >= o && (!c || now <= c);
      })
      .map((r) => r.month)
      .sort();

    if (targetMonth < currentMonth) {
      return {
        month: targetMonth,
        mode: 'closed' as const,
        openAt: null,
        closeAt: null,
        isOpen: false,
        isPastMonth: true,
        recommendedMonth,
        openMonths,
        reason:
          'Bulan sudah lewat. Pengisian jadwal hanya untuk bulan yang dibuka owner.',
      };
    }

    const res = await this.db.query<ShiftWindowRow>(
      `SELECT month, mode, open_at, close_at, updated_by, updated_at
       FROM shift_schedule_windows
       WHERE month = $1`,
      [targetMonth],
    );
    const row = res.rows[0];
    if (!row) {
      return {
        month: targetMonth,
        mode: 'closed' as const,
        openAt: null,
        closeAt: null,
        isOpen: false,
        isPastMonth: false,
        recommendedMonth,
        openMonths,
        reason:
          openMonths.length > 0
            ? `Pengisian hanya dibuka untuk bulan ${openMonths.join(', ')}`
            : 'Owner belum membuka pengisian jadwal untuk bulan ini',
      };
    }

    const openAt = row.open_at ? new Date(row.open_at) : null;
    const closeAt = row.close_at ? new Date(row.close_at) : null;

    let isOpen = false;
    let reason = 'Pengisian jadwal sedang ditutup oleh owner';

    if (row.mode === 'open') {
      isOpen = true;
      reason = 'Pengisian jadwal sedang dibuka oleh owner';
    } else if (row.mode === 'auto') {
      if (!openAt) {
        isOpen = false;
        reason = 'Jadwal buka otomatis belum diatur owner';
      } else if (now < openAt) {
        isOpen = false;
        reason = `Pengisian jadwal akan dibuka otomatis pada ${openAt.toLocaleString('id-ID')}`;
      } else if (closeAt && now > closeAt) {
        isOpen = false;
        reason = `Batas waktu pengisian jadwal telah berakhir pada ${closeAt.toLocaleString('id-ID')}`;
      } else {
        isOpen = true;
        reason = closeAt
          ? `Pengisian jadwal terbuka otomatis s/d ${closeAt.toLocaleString('id-ID')}`
          : 'Pengisian jadwal sedang terbuka otomatis';
      }
    }

    return {
      month: row.month,
      mode: row.mode,
      openAt: openAt ? openAt.toISOString() : null,
      closeAt: closeAt ? closeAt.toISOString() : null,
      isOpen,
      isPastMonth: false,
      recommendedMonth,
      openMonths,
      reason,
    };
  }

  async updateShiftWindow(userId: string, dto: UpdateShiftWindowDto) {
    const currentMonth = this.getCurrentMonthWib();
    if (dto.month < currentMonth) {
      throw new BadRequestException(
        'Tidak dapat membuka pengisian jadwal untuk bulan yang sudah lewat',
      );
    }

    const openAt = dto.openAt ? new Date(dto.openAt) : null;
    const closeAt = dto.closeAt ? new Date(dto.closeAt) : null;

    if (openAt && closeAt && closeAt <= openAt) {
      throw new BadRequestException(
        'Waktu tutup otomatis harus setelah waktu buka otomatis',
      );
    }

    await this.db.withTransaction(async (client) => {
      // Strictly allow only the active opened month when owner clicks "Buka Sekarang"
      if (dto.mode === 'open') {
        await client.query(
          `UPDATE shift_schedule_windows
           SET mode = 'closed', updated_by = $1, updated_at = NOW()
           WHERE month <> $2 AND mode = 'open'`,
          [userId, dto.month],
        );
      }

      await client.query(
        `INSERT INTO shift_schedule_windows (month, mode, open_at, close_at, updated_by, updated_at)
         VALUES ($1, $2, $3, $4, $5, NOW())
         ON CONFLICT (month)
         DO UPDATE SET
           mode = EXCLUDED.mode,
           open_at = EXCLUDED.open_at,
           close_at = EXCLUDED.close_at,
           updated_by = EXCLUDED.updated_by,
           updated_at = NOW()`,
        [dto.month, dto.mode, openAt, closeAt, userId],
      );
    });

    return this.getShiftWindow(dto.month);
  }

  async getMonthlyShiftSummary(month?: string) {
    const targetMonth = this.resolveMonth(month);
    const [window, shifts, requests, attendance] = await Promise.all([
      this.getShiftWindow(targetMonth),
      this.listShifts(targetMonth),
      this.listShiftRequests('', true, targetMonth),
      this.listAttendance(targetMonth),
    ]);

    const byUser = new Map<
      string,
      {
        userId: string;
        name: string;
        role: string;
        pagiCount: number;
        malamCount: number;
        liburCount: number;
        attendanceCount: number;
        lastFilledAt: string | null;
        entries: {
          date: string;
          shiftType: 'pagi' | 'malam' | 'libur';
          source: 'shift' | 'request';
        }[];
      }
    >();

    const ensureUser = (userId: string, name: string, role: string) => {
      let item = byUser.get(userId);
      if (!item) {
        item = {
          userId,
          name,
          role,
          pagiCount: 0,
          malamCount: 0,
          liburCount: 0,
          attendanceCount: 0,
          lastFilledAt: null,
          entries: [],
        };
        byUser.set(userId, item);
      }
      return item;
    };

    const seenKeys = new Set<string>();

    for (const req of requests) {
      if (req.status === 'rejected') continue;
      const item = ensureUser(
        req.userId,
        req.userName ?? 'Karyawan',
        req.userRole ?? 'barista',
      );
      const key = `${req.userId}|${req.date}|${req.shiftType}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        item.entries.push({
          date: req.date,
          shiftType: req.shiftType,
          source: 'request',
        });
        if (req.shiftType === 'pagi') item.pagiCount += 1;
        else if (req.shiftType === 'malam') item.malamCount += 1;
        else item.liburCount += 1;
      }
      const createdIso = new Date(req.createdAt).toISOString();
      if (!item.lastFilledAt || createdIso > item.lastFilledAt) {
        item.lastFilledAt = createdIso;
      }
    }

    for (const shift of shifts) {
      for (const a of shift.assignments) {
        const item = ensureUser(a.userId, a.name, a.role);
        const key = `${a.userId}|${shift.date}|${shift.type}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          item.entries.push({
            date: shift.date,
            shiftType: shift.type,
            source: 'shift',
          });
          if (shift.type === 'pagi') item.pagiCount += 1;
          else item.malamCount += 1;
        }
      }
    }

    for (const att of attendance) {
      const item = ensureUser(att.userId, att.userName, att.userRole);
      item.attendanceCount += 1;
    }

    const participants = Array.from(byUser.values())
      .map((p) => ({
        ...p,
        entries: p.entries.sort((a, b) => a.date.localeCompare(b.date)),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      month: targetMonth,
      window,
      participants,
    };
  }

  async createShiftRequest(
    userId: string,
    dto: CreateShiftRequestDto,
    isManager = false,
  ) {
    const date = dto.date.slice(0, 10);
    const month = date.slice(0, 7);
    const todayWib = this.getTodayWib();
    const currentMonthWib = this.getCurrentMonthWib();

    if (!isManager) {
      if (month < currentMonthWib) {
        throw new ForbiddenException(
          'Tidak dapat mengisi jadwal untuk bulan yang sudah lewat',
        );
      }
      if (date < todayWib) {
        throw new BadRequestException(
          'Tidak dapat mengisi jadwal untuk tanggal yang sudah lewat',
        );
      }
      const window = await this.getShiftWindow(month);
      if (!window.isOpen) {
        throw new ForbiddenException(window.reason);
      }
    }

    return this.db.withTransaction(async (client) => {
      // Enforce slot capacity strictly before writing: pagi = 1, malam = 2
      let shiftId: string | null = null;
      if (dto.shiftType === 'pagi' || dto.shiftType === 'malam') {
        const maxSlots = this.getMaxSlots(dto.shiftType);
        const startTime = dto.shiftType === 'pagi' ? '08:00' : '15:00';
        const endTime = dto.shiftType === 'pagi' ? '16:00' : '23:00';

        const shiftRes = await client.query<{ id: string; slot_count: number }>(
          `INSERT INTO shifts (date, type, slot_count, start_time, end_time)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (date, type)
           DO UPDATE SET slot_count = LEAST(shifts.slot_count, $3)
           RETURNING id, slot_count`,
          [date, dto.shiftType, maxSlots, startTime, endTime],
        );
        shiftId = shiftRes.rows[0].id;
        const effectiveLimit = Math.min(shiftRes.rows[0].slot_count, maxSlots);

        // Lock shift row to prevent race conditions when two baristas submit simultaneously
        await client.query('SELECT id FROM shifts WHERE id = $1 FOR UPDATE', [
          shiftId,
        ]);

        const othersRes = await client.query<{ user_id: string; name: string }>(
          `SELECT sa.user_id, u.name
           FROM shift_assignments sa
           INNER JOIN users u ON u.id = sa.user_id
           WHERE sa.shift_id = $1 AND sa.user_id <> $2
           ORDER BY sa.assigned_at ASC`,
          [shiftId, userId],
        );

        if (othersRes.rows.length >= effectiveLimit) {
          const names = othersRes.rows.map((o) => o.name).join(', ');
          if (dto.shiftType === 'pagi') {
            throw new ConflictException(
              `Shift Pagi tanggal ${date} sudah terisi oleh ${names} (maks 1 orang).`,
            );
          }
          throw new ConflictException(
            `Shift Malam tanggal ${date} sudah penuh (${names}, maks 2 orang).`,
          );
        }
      }

      // Replace any other shift type the same user previously picked on this same date
      await client.query(
        `DELETE FROM shift_assignments sa
         USING shifts s
         WHERE sa.shift_id = s.id
           AND sa.user_id = $1
           AND s.date = $2
           AND s.type <> $3`,
        [userId, date, dto.shiftType],
      );
      await client.query(
        `DELETE FROM shift_requests
         WHERE user_id = $1 AND date = $2 AND shift_type <> $3`,
        [userId, date, dto.shiftType],
      );

      const res = await client.query<ShiftRequestRow>(
        `INSERT INTO shift_requests (user_id, date, shift_type, status, note)
         VALUES ($1, $2, $3, 'approved', $4)
         ON CONFLICT (user_id, date, shift_type)
         DO UPDATE SET note = EXCLUDED.note, status = 'approved', updated_at = NOW()
         RETURNING id, user_id, to_char(date, 'YYYY-MM-DD') AS date, shift_type,
                   status, note, reviewed_by, reviewed_at, created_at, updated_at`,
        [userId, date, dto.shiftType, dto.note ?? null],
      );
      const r = res.rows[0];

      if (shiftId) {
        await client.query(
          `INSERT INTO shift_assignments (shift_id, user_id)
           VALUES ($1, $2)
           ON CONFLICT (shift_id, user_id) DO NOTHING`,
          [shiftId, userId],
        );
      }

      return {
        id: r.id,
        userId: r.user_id,
        date: r.date,
        shiftType: r.shift_type,
        status: r.status,
        note: r.note,
        createdAt: r.created_at,
      };
    });
  }

  async updateShiftRequestStatus(
    id: string,
    reviewerId: string,
    dto: UpdateShiftRequestStatusDto,
  ) {
    const res = await this.db.query<ShiftRequestRow>(
      `UPDATE shift_requests
       SET status = $1, reviewed_by = $2, reviewed_at = NOW(), updated_at = NOW()
       WHERE id = $3
       RETURNING id, user_id, to_char(date, 'YYYY-MM-DD') AS date, shift_type,
                 status, note, reviewed_by, reviewed_at, created_at, updated_at`,
      [dto.status, reviewerId, id],
    );
    const r = res.rows[0];
    if (!r) {
      throw new NotFoundException('Pengajuan jadwal tidak ditemukan');
    }
    return {
      id: r.id,
      userId: r.user_id,
      date: r.date,
      shiftType: r.shift_type,
      status: r.status,
      note: r.note,
      reviewedBy: r.reviewed_by,
      reviewedAt: r.reviewed_at,
    };
  }

  async deleteShiftRequest(id: string, userId: string, isManager: boolean) {
    return this.db.withTransaction(async (client) => {
      const res = await client.query<ShiftRequestRow>(
        `SELECT id, user_id, to_char(date, 'YYYY-MM-DD') AS date, shift_type, status
         FROM shift_requests WHERE id = $1`,
        [id],
      );
      const existing = res.rows[0];
      if (!existing) {
        throw new NotFoundException('Pengajuan jadwal tidak ditemukan');
      }
      if (!isManager && existing.user_id !== userId) {
        throw new BadRequestException(
          'Tidak dapat menghapus pengajuan milik orang lain',
        );
      }

      if (existing.shift_type === 'pagi' || existing.shift_type === 'malam') {
        await client.query(
          `DELETE FROM shift_assignments sa
           USING shifts s
           WHERE sa.shift_id = s.id
             AND sa.user_id = $1
             AND s.date = $2
             AND s.type = $3`,
          [existing.user_id, existing.date, existing.shift_type],
        );
      }

      await client.query('DELETE FROM shift_requests WHERE id = $1', [id]);
      return { id, deleted: true };
    });
  }
}
