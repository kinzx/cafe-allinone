import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

export interface AuditLogInput {
  userId?: string | null;
  action: string;
  entity?: string | null;
  entityId?: string | null;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}

interface AuditLogRow {
  id: string;
  user_id: string | null;
  user_name: string | null;
  action: string;
  entity: string | null;
  entity_id: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  created_at: Date;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly db: DatabaseService) {}

  async log(input: AuditLogInput): Promise<void> {
    try {
      await this.db.query(
        `INSERT INTO audit_logs (user_id, action, entity, entity_id, before, after)
         VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb)`,
        [
          input.userId ?? null,
          input.action,
          input.entity ?? null,
          input.entityId ?? null,
          input.before ? JSON.stringify(input.before) : null,
          input.after ? JSON.stringify(input.after) : null,
        ],
      );
    } catch (err) {
      this.logger.warn(
        `Failed to write audit log (${input.action}): ${err instanceof Error ? err.message : 'unknown'}`,
      );
    }
  }

  async findRecent(limit = 100) {
    const safeLimit = Math.min(Math.max(limit, 1), 200);
    const res = await this.db.query<AuditLogRow>(
      `SELECT a.id, a.user_id, u.name AS user_name, a.action, a.entity, a.entity_id,
              a.before, a.after, a.created_at
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.user_id
       ORDER BY a.created_at DESC
       LIMIT $1`,
      [safeLimit],
    );
    return res.rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      userName: r.user_name,
      action: r.action,
      entity: r.entity,
      entityId: r.entity_id,
      before: r.before,
      after: r.after,
      createdAt: r.created_at,
    }));
  }
}
