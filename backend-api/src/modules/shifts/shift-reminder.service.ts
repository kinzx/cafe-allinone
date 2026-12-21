import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { EventsGateway } from '../events/events.gateway';

export interface UpcomingShiftReminder {
  shiftId: string;
  date: string;
  type: 'pagi' | 'malam';
  startTime: string;
  endTime: string;
  kind: 'H-1' | '2_HOURS';
  minutesUntilStart: number;
  assignees: { userId: string; name: string; role: string }[];
}

interface ShiftReminderRow {
  id: string;
  date: string;
  type: 'pagi' | 'malam';
  start_time: string;
  end_time: string;
  minutes_until_start: string;
}

@Injectable()
export class ShiftReminderService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ShiftReminderService.name);
  private timer: NodeJS.Timeout | null = null;
  private readonly sentKeys = new Set<string>();

  constructor(
    private readonly db: DatabaseService,
    private readonly eventsGateway: EventsGateway,
  ) {}

  onModuleInit(): void {
    // Check upcoming shifts every 30 minutes
    this.timer = setInterval(() => {
      this.broadcastReminders().catch((err) => {
        this.logger.warn(
          `Shift reminder check failed: ${err instanceof Error ? err.message : 'unknown'}`,
        );
      });
    }, 30 * 60_000);
    this.timer.unref?.();
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async getUpcomingReminders(): Promise<UpcomingShiftReminder[]> {
    const res = await this.db.query<ShiftReminderRow>(
      `SELECT id, to_char(date, 'YYYY-MM-DD') AS date, type,
              start_time::text, end_time::text,
              EXTRACT(EPOCH FROM ((date + start_time) AT TIME ZONE 'Asia/Jakarta' - NOW())) / 60 AS minutes_until_start
       FROM shifts
       WHERE (date + start_time) AT TIME ZONE 'Asia/Jakarta' > NOW()
         AND (date + start_time) AT TIME ZONE 'Asia/Jakarta' <= NOW() + INTERVAL '25 hours'
       ORDER BY date ASC, start_time ASC`,
    );

    if (res.rows.length === 0) {
      return [];
    }

    const shiftIds = res.rows.map((r) => r.id);
    const assignRes = await this.db.query<{
      shift_id: string;
      user_id: string;
      name: string;
      role: string;
    }>(
      `SELECT sa.shift_id, sa.user_id, u.name, u.role
       FROM shift_assignments sa
       INNER JOIN users u ON u.id = sa.user_id
       WHERE sa.shift_id = ANY($1::uuid[])`,
      [shiftIds],
    );

    const assignMap = new Map<
      string,
      { userId: string; name: string; role: string }[]
    >();
    for (const row of assignRes.rows) {
      const list = assignMap.get(row.shift_id) ?? [];
      list.push({ userId: row.user_id, name: row.name, role: row.role });
      assignMap.set(row.shift_id, list);
    }

    const reminders: UpcomingShiftReminder[] = [];
    for (const row of res.rows) {
      const mins = Math.round(Number(row.minutes_until_start));
      let kind: 'H-1' | '2_HOURS' | null = null;
      if (mins <= 120) {
        kind = '2_HOURS';
      } else if (mins >= 22 * 60 && mins <= 25 * 60) {
        kind = 'H-1';
      }
      if (!kind) continue;

      reminders.push({
        shiftId: row.id,
        date: row.date,
        type: row.type,
        startTime: row.start_time,
        endTime: row.end_time,
        kind,
        minutesUntilStart: mins,
        assignees: assignMap.get(row.id) ?? [],
      });
    }

    return reminders;
  }

  async broadcastReminders(): Promise<number> {
    const reminders = await this.getUpcomingReminders();
    let emitted = 0;

    for (const r of reminders) {
      const key = `${r.shiftId}:${r.kind}`;
      if (this.sentKeys.has(key)) continue;
      this.sentKeys.add(key);
      this.eventsGateway.emitShiftReminder({
        shiftId: r.shiftId,
        date: r.date,
        type: r.type,
        startTime: r.startTime,
        kind: r.kind,
        minutesUntilStart: r.minutesUntilStart,
        assignees: r.assignees,
      });
      emitted += 1;
    }

    return emitted;
  }
}
