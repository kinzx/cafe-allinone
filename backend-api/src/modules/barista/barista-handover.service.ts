import { Injectable } from '@nestjs/common';
import { IsArray, IsIn, IsOptional, IsString } from 'class-validator';
import { DatabaseService } from '../../database/database.service';

export class CreateHandoverDto {
  @IsIn(['pagi', 'malam'])
  shiftType!: 'pagi' | 'malam';

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  checklist?: string[];

  @IsOptional()
  @IsString()
  note?: string;
}

interface HandoverRow {
  id: string;
  user_id: string | null;
  user_name: string | null;
  date: string;
  shift_type: 'pagi' | 'malam';
  checklist: string[];
  note: string | null;
  created_at: Date;
}

@Injectable()
export class BaristaHandoverService {
  constructor(private readonly db: DatabaseService) {}

  async listRecent(limit = 20) {
    const safeLimit = Math.min(Math.max(limit, 1), 100);
    const res = await this.db.query<HandoverRow>(
      `SELECT h.id, h.user_id, u.name AS user_name,
              to_char(h.date, 'YYYY-MM-DD') AS date,
              h.shift_type, h.checklist, h.note, h.created_at
       FROM barista_handovers h
       LEFT JOIN users u ON u.id = h.user_id
       ORDER BY h.created_at DESC
       LIMIT $1`,
      [safeLimit],
    );
    return res.rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      userName: r.user_name,
      date: r.date,
      shiftType: r.shift_type,
      checklist: Array.isArray(r.checklist) ? r.checklist : [],
      note: r.note,
      createdAt: r.created_at,
    }));
  }

  async create(userId: string, dto: CreateHandoverDto) {
    const res = await this.db.query<HandoverRow>(
      `INSERT INTO barista_handovers (user_id, shift_type, checklist, note)
       VALUES ($1, $2, $3::jsonb, $4)
       RETURNING id, user_id, NULL::text AS user_name,
                 to_char(date, 'YYYY-MM-DD') AS date,
                 shift_type, checklist, note, created_at`,
      [
        userId,
        dto.shiftType,
        JSON.stringify(dto.checklist ?? []),
        dto.note ?? null,
      ],
    );
    const r = res.rows[0];
    return {
      id: r.id,
      userId: r.user_id,
      date: r.date,
      shiftType: r.shift_type,
      checklist: Array.isArray(r.checklist) ? r.checklist : [],
      note: r.note,
      createdAt: r.created_at,
    };
  }
}
