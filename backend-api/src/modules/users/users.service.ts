import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { DatabaseService } from '../../database/database.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserEntity, UserWithPinRow } from './entities/user.entity';

interface UserRow {
  id: string;
  name: string;
  role: UserEntity['role'];
  phone: string | null;
  email: string | null;
  active: boolean;
  created_at: Date;
  updated_at: Date;
}

const USER_SELECT_COLUMNS =
  'id, name, role, phone, email, active, created_at, updated_at';

@Injectable()
export class UsersService {
  constructor(private readonly db: DatabaseService) {}

  private mapRow(row: UserRow): UserEntity {
    return {
      id: row.id,
      name: row.name,
      role: row.role,
      phone: row.phone,
      email: row.email,
      active: row.active,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async findAll(): Promise<UserEntity[]> {
    const result = await this.db.query<UserRow>(
      `SELECT ${USER_SELECT_COLUMNS} FROM users ORDER BY created_at ASC`,
    );
    return result.rows.map((row) => this.mapRow(row));
  }

  async findById(id: string): Promise<UserEntity> {
    const result = await this.db.query<UserRow>(
      `SELECT ${USER_SELECT_COLUMNS} FROM users WHERE id = $1`,
      [id],
    );
    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException('User tidak ditemukan');
    }
    return this.mapRow(row);
  }

  async findByPhoneWithPin(phone: string): Promise<UserWithPinRow | null> {
    const result = await this.db.query<UserWithPinRow>(
      `SELECT ${USER_SELECT_COLUMNS}, pin_hash FROM users WHERE phone = $1`,
      [phone],
    );
    return result.rows[0] ?? null;
  }

  async countUsers(): Promise<number> {
    const result = await this.db.query<{ count: string }>(
      'SELECT COUNT(*)::text AS count FROM users',
    );
    return Number(result.rows[0]?.count ?? 0);
  }

  async createInitialOwner(dto: {
    name: string;
    phone: string;
    email?: string;
    pin: string;
  }): Promise<UserEntity> {
    const pinHash = await bcrypt.hash(dto.pin, 10);
    return this.db.withTransaction(async (client) => {
      await client.query('LOCK TABLE users IN EXCLUSIVE MODE');
      const countResult = await client.query<{ count: string }>(
        'SELECT COUNT(*)::text AS count FROM users',
      );
      if (Number(countResult.rows[0]?.count ?? 0) > 0) {
        throw new ConflictException(
          'Setup awal sudah selesai karena akun pengguna sudah ada',
        );
      }
      const inserted = await client.query<UserRow>(
        `INSERT INTO users (name, role, phone, email, pin_hash, active)
         VALUES ($1, 'owner', $2, $3, $4, TRUE)
         RETURNING ${USER_SELECT_COLUMNS}`,
        [dto.name.trim(), dto.phone.trim(), dto.email?.trim() || null, pinHash],
      );
      return this.mapRow(inserted.rows[0]);
    });
  }

  async create(dto: CreateUserDto): Promise<UserEntity> {
    const pinHash = await bcrypt.hash(dto.pin, 10);
    try {
      const result = await this.db.query<UserRow>(
        `INSERT INTO users (name, role, phone, email, pin_hash, active)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING ${USER_SELECT_COLUMNS}`,
        [
          dto.name,
          dto.role,
          dto.phone,
          dto.email ?? null,
          pinHash,
          dto.active ?? true,
        ],
      );
      return this.mapRow(result.rows[0]);
    } catch (error: unknown) {
      const pgError = error as { code?: string };
      if (pgError.code === '23505') {
        throw new ConflictException('Email atau nomor HP sudah terdaftar');
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateUserDto): Promise<UserEntity> {
    const existing = await this.findById(id);

    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (dto.name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      values.push(dto.name);
    }
    if (dto.role !== undefined) {
      fields.push(`role = $${paramIndex++}`);
      values.push(dto.role);
    }
    if (dto.phone !== undefined) {
      fields.push(`phone = $${paramIndex++}`);
      values.push(dto.phone);
    }
    if (dto.email !== undefined) {
      fields.push(`email = $${paramIndex++}`);
      values.push(dto.email);
    }
    if (dto.pin !== undefined) {
      const pinHash = await bcrypt.hash(dto.pin, 10);
      fields.push(`pin_hash = $${paramIndex++}`);
      values.push(pinHash);
    }
    if (dto.active !== undefined) {
      fields.push(`active = $${paramIndex++}`);
      values.push(dto.active);
    }

    if (fields.length === 0) {
      return existing;
    }

    fields.push('updated_at = NOW()');
    values.push(id);

    try {
      const result = await this.db.query<UserRow>(
        `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramIndex}
         RETURNING ${USER_SELECT_COLUMNS}`,
        values,
      );
      return this.mapRow(result.rows[0]);
    } catch (error: unknown) {
      const pgError = error as { code?: string };
      if (pgError.code === '23505') {
        throw new ConflictException('Email atau nomor HP sudah terdaftar');
      }
      throw error;
    }
  }

  async remove(
    id: string,
    actorId: string,
  ): Promise<{ id: string; deleted: boolean; user: UserEntity }> {
    if (id === actorId) {
      throw new BadRequestException(
        'Tidak dapat menghapus akun yang sedang digunakan',
      );
    }

    const existing = await this.findById(id);

    await this.db.withTransaction(async (client) => {
      // Preserve historical operational records by detaching user references
      await client.query(
        'UPDATE stock_movements SET created_by = NULL WHERE created_by = $1',
        [id],
      );
      await client.query(
        'UPDATE orders SET created_by = NULL WHERE created_by = $1',
        [id],
      );
      await client.query(
        'UPDATE shift_assignments SET user_id = NULL WHERE user_id = $1',
        [id],
      );
      await client.query(
        'UPDATE attendance SET user_id = NULL WHERE user_id = $1',
        [id],
      );
      await client.query(
        'UPDATE cash_sessions SET user_id = NULL WHERE user_id = $1',
        [id],
      );
      await client.query(
        'UPDATE expenses SET created_by = NULL WHERE created_by = $1',
        [id],
      );
      await client.query(
        'UPDATE audit_logs SET user_id = NULL WHERE user_id = $1',
        [id],
      );
      await client.query('DELETE FROM users WHERE id = $1', [id]);
    });

    return { id, deleted: true, user: existing };
  }
}
