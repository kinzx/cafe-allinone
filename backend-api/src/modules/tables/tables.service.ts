import { randomBytes } from 'crypto';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { MenusService } from '../menus/menus.service';
import { CreateTableDto, UpdateTableDto } from './dto/manage-table.dto';
import {
  QrCodeEntity,
  TableEntity,
  TableStatus,
} from './entities/table.entity';

interface TableRow {
  id: string;
  number: number;
  area: string | null;
  capacity: number;
  status: TableStatus;
  is_meeting_room: boolean;
  active: boolean;
  qr_token: string | null;
  created_at: Date;
}

interface QrCodeRow {
  id: string;
  table_id: string;
  token: string;
  active: boolean;
  created_at: Date;
}

@Injectable()
export class TablesService {
  constructor(
    private readonly db: DatabaseService,
    private readonly menusService: MenusService,
  ) {}

  private generateShortQrToken(): string {
    const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
    const bytes = randomBytes(8);
    let token = '';
    for (let i = 0; i < 8; i++) {
      token += alphabet[bytes[i] % alphabet.length];
    }
    return token;
  }

  private mapTable(row: TableRow): TableEntity {
    return {
      id: row.id,
      number: row.number,
      area: row.area,
      capacity: row.capacity,
      status: row.status,
      isMeetingRoom: Boolean(row.is_meeting_room),
      active: row.active,
      qrToken: row.qr_token,
      createdAt: row.created_at,
    };
  }

  async findAllTables(): Promise<TableEntity[]> {
    const result = await this.db.query<TableRow>(
      `SELECT t.id, t.number, t.area, t.capacity, t.status, t.is_meeting_room,
              t.active, t.created_at, q.token AS qr_token
       FROM tables t
       LEFT JOIN qr_codes q ON q.table_id = t.id AND q.active = TRUE
       WHERE t.active = TRUE
       ORDER BY t.number ASC`,
    );
    return result.rows.map((row) => this.mapTable(row));
  }

  async findById(id: string): Promise<TableEntity> {
    const result = await this.db.query<TableRow>(
      `SELECT t.id, t.number, t.area, t.capacity, t.status, t.is_meeting_room,
              t.active, t.created_at, q.token AS qr_token
       FROM tables t
       LEFT JOIN qr_codes q ON q.table_id = t.id AND q.active = TRUE
       WHERE t.id = $1`,
      [id],
    );
    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException('Meja tidak ditemukan');
    }
    return this.mapTable(row);
  }

  async createTable(dto: CreateTableDto): Promise<TableEntity> {
    const tableId = await this.db.withTransaction(async (client) => {
      const existing = await client.query<{ id: string; active: boolean }>(
        'SELECT id, active FROM tables WHERE number = $1 FOR UPDATE',
        [dto.number],
      );

      let id: string;
      if (existing.rows[0]) {
        if (existing.rows[0].active) {
          throw new ConflictException(`Meja nomor ${dto.number} sudah ada`);
        }
        // Reactivate previously removed table number
        id = existing.rows[0].id;
        await client.query(
          `UPDATE tables
           SET area = $1, capacity = $2, is_meeting_room = $3,
               status = 'kosong', active = TRUE
           WHERE id = $4`,
          [
            dto.area ?? 'Indoor',
            dto.capacity ?? 4,
            dto.isMeetingRoom ?? false,
            id,
          ],
        );
      } else {
        const inserted = await client.query<{ id: string }>(
          `INSERT INTO tables (number, area, capacity, is_meeting_room, status, active)
           VALUES ($1, $2, $3, $4, 'kosong', TRUE)
           RETURNING id`,
          [
            dto.number,
            dto.area ?? 'Indoor',
            dto.capacity ?? 4,
            dto.isMeetingRoom ?? false,
          ],
        );
        id = inserted.rows[0].id;
      }

      const activeQr = await client.query(
        'SELECT id FROM qr_codes WHERE table_id = $1 AND active = TRUE',
        [id],
      );
      if (activeQr.rowCount === 0) {
        const token = this.generateShortQrToken();
        await client.query(
          'INSERT INTO qr_codes (table_id, token, active) VALUES ($1, $2, TRUE)',
          [id, token],
        );
      }

      return id;
    });

    return this.findById(tableId);
  }

  async updateTable(id: string, dto: UpdateTableDto): Promise<TableEntity> {
    const existing = await this.findById(id);
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (dto.area !== undefined) {
      fields.push(`area = $${idx++}`);
      values.push(dto.area);
    }
    if (dto.capacity !== undefined) {
      fields.push(`capacity = $${idx++}`);
      values.push(dto.capacity);
    }
    if (dto.isMeetingRoom !== undefined) {
      fields.push(`is_meeting_room = $${idx++}`);
      values.push(dto.isMeetingRoom);
    }

    if (fields.length === 0) {
      return existing;
    }

    values.push(id);
    await this.db.query(
      `UPDATE tables SET ${fields.join(', ')} WHERE id = $${idx}`,
      values,
    );
    return this.findById(id);
  }

  async removeTable(id: string): Promise<{ id: string; removed: boolean }> {
    await this.findById(id);
    await this.db.withTransaction(async (client) => {
      await client.query(
        "UPDATE tables SET active = FALSE, status = 'kosong' WHERE id = $1",
        [id],
      );
      await client.query(
        'UPDATE qr_codes SET active = FALSE WHERE table_id = $1',
        [id],
      );
    });
    return { id, removed: true };
  }

  async updateStatus(id: string, status: TableStatus): Promise<TableEntity> {
    await this.findById(id);
    await this.db.query('UPDATE tables SET status = $1 WHERE id = $2', [
      status,
      id,
    ]);
    return this.findById(id);
  }

  async regenerateQrToken(tableId: string): Promise<QrCodeEntity> {
    await this.findById(tableId);
    const newToken = this.generateShortQrToken();

    return this.db.withTransaction(async (client) => {
      await client.query(
        'UPDATE qr_codes SET active = FALSE WHERE table_id = $1 AND active = TRUE',
        [tableId],
      );
      const inserted = await client.query<QrCodeRow>(
        `INSERT INTO qr_codes (table_id, token, active)
         VALUES ($1, $2, TRUE)
         RETURNING id, table_id, token, active, created_at`,
        [tableId, newToken],
      );
      const row = inserted.rows[0];
      return {
        id: row.id,
        tableId: row.table_id,
        token: row.token,
        active: row.active,
        createdAt: row.created_at,
      };
    });
  }

  async getCustomerTableAndMenu(token: string) {
    const result = await this.db.query<TableRow>(
      `SELECT t.id, t.number, t.area, t.capacity, t.status, t.is_meeting_room,
              t.active, t.created_at, q.token AS qr_token
       FROM qr_codes q
       INNER JOIN tables t ON t.id = q.table_id
       WHERE q.token = $1 AND q.active = TRUE AND t.active = TRUE`,
      [token],
    );
    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException('Meja tidak ditemukan');
    }

    const categories = await this.menusService.getActiveCategoriesWithMenus();
    return {
      table: {
        id: row.id,
        number: row.number,
        area: row.area,
        capacity: row.capacity,
        status: row.status,
        isMeetingRoom: Boolean(row.is_meeting_room),
      },
      categories,
    };
  }
}
