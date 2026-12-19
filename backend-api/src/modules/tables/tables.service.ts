import { randomBytes } from 'crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { MenusService } from '../menus/menus.service';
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

  private mapTable(row: TableRow): TableEntity {
    return {
      id: row.id,
      number: row.number,
      area: row.area,
      capacity: row.capacity,
      status: row.status,
      active: row.active,
      qrToken: row.qr_token,
      createdAt: row.created_at,
    };
  }

  async findAllTables(): Promise<TableEntity[]> {
    const result = await this.db.query<TableRow>(
      `SELECT t.id, t.number, t.area, t.capacity, t.status, t.active, t.created_at,
              q.token AS qr_token
       FROM tables t
       LEFT JOIN qr_codes q ON q.table_id = t.id AND q.active = TRUE
       WHERE t.active = TRUE
       ORDER BY t.number ASC`,
    );
    return result.rows.map((row) => this.mapTable(row));
  }

  async findById(id: string): Promise<TableEntity> {
    const result = await this.db.query<TableRow>(
      `SELECT t.id, t.number, t.area, t.capacity, t.status, t.active, t.created_at,
              q.token AS qr_token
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
    const newToken = randomBytes(16).toString('hex');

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
      `SELECT t.id, t.number, t.area, t.capacity, t.status, t.active, t.created_at,
              q.token AS qr_token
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
      },
      categories,
    };
  }
}
