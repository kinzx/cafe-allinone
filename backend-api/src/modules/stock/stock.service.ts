import { Injectable, NotFoundException } from '@nestjs/common';
import { PoolClient } from 'pg';
import { DatabaseService } from '../../database/database.service';
import { EventsGateway } from '../events/events.gateway';
import {
  CreateIngredientDto,
  RecordStockMovementDto,
  UpdateIngredientDto,
  UpsertRecipeDto,
} from './dto/stock.dto';

interface IngredientRow {
  id: string;
  name: string;
  unit: string;
  stock: string;
  min_stock: string;
  active: boolean;
  created_at: Date;
}

interface RecipeRow {
  id: string;
  menu_id: string;
  ingredient_id: string;
  ingredient_name?: string;
  ingredient_unit?: string;
  qty: string;
}

interface OrderDeductionRow {
  ingredient_id: string;
  ingredient_name: string;
  unit: string;
  total_qty: string;
}

@Injectable()
export class StockService {
  constructor(
    private readonly db: DatabaseService,
    private readonly eventsGateway: EventsGateway,
  ) {}

  private mapIngredient(row: IngredientRow) {
    return {
      id: row.id,
      name: row.name,
      unit: row.unit,
      stock: Number(row.stock),
      minStock: Number(row.min_stock),
      isLow: Number(row.stock) <= Number(row.min_stock),
      active: row.active,
      createdAt: row.created_at,
    };
  }

  async findAllIngredients(includeInactive = false) {
    const where = includeInactive ? '' : 'WHERE active = TRUE';
    const res = await this.db.query<IngredientRow>(
      `SELECT * FROM ingredients ${where} ORDER BY name ASC`,
    );
    return res.rows.map((r) => this.mapIngredient(r));
  }

  async findLowStockAlerts() {
    const res = await this.db.query<IngredientRow>(
      `SELECT * FROM ingredients
       WHERE active = TRUE AND stock <= min_stock
       ORDER BY (stock - min_stock) ASC, name ASC`,
    );
    return res.rows.map((r) => this.mapIngredient(r));
  }

  async createIngredient(dto: CreateIngredientDto) {
    const res = await this.db.query<IngredientRow>(
      `INSERT INTO ingredients (name, unit, stock, min_stock, active)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        dto.name,
        dto.unit,
        dto.stock ?? 0,
        dto.minStock ?? 0,
        dto.active ?? true,
      ],
    );
    return this.mapIngredient(res.rows[0]);
  }

  async updateIngredient(id: string, dto: UpdateIngredientDto) {
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (dto.name !== undefined) {
      fields.push(`name = $${idx++}`);
      values.push(dto.name);
    }
    if (dto.unit !== undefined) {
      fields.push(`unit = $${idx++}`);
      values.push(dto.unit);
    }
    if (dto.minStock !== undefined) {
      fields.push(`min_stock = $${idx++}`);
      values.push(dto.minStock);
    }
    if (dto.active !== undefined) {
      fields.push(`active = $${idx++}`);
      values.push(dto.active);
    }

    if (fields.length === 0) {
      const existing = await this.db.query<IngredientRow>(
        'SELECT * FROM ingredients WHERE id = $1',
        [id],
      );
      if (!existing.rows[0]) {
        throw new NotFoundException('Bahan baku tidak ditemukan');
      }
      return this.mapIngredient(existing.rows[0]);
    }

    values.push(id);
    const res = await this.db.query<IngredientRow>(
      `UPDATE ingredients SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values,
    );
    if (!res.rows[0]) {
      throw new NotFoundException('Bahan baku tidak ditemukan');
    }
    return this.mapIngredient(res.rows[0]);
  }

  async recordMovement(
    ingredientId: string,
    dto: RecordStockMovementDto,
    userId: string,
  ) {
    return this.db.withTransaction(async (client) => {
      const ingRes = await client.query<IngredientRow>(
        'SELECT * FROM ingredients WHERE id = $1 FOR UPDATE',
        [ingredientId],
      );
      const ingredient = ingRes.rows[0];
      if (!ingredient) {
        throw new NotFoundException('Bahan baku tidak ditemukan');
      }

      const currentStock = Number(ingredient.stock);
      let nextStock = currentStock;

      if (dto.type === 'in') {
        nextStock = currentStock + dto.qty;
      } else if (dto.type === 'out' || dto.type === 'waste') {
        nextStock = Math.max(0, currentStock - dto.qty);
      } else if (dto.type === 'opname' || dto.type === 'adjust') {
        nextStock = Math.max(0, dto.qty);
      }

      const updatedRes = await client.query<IngredientRow>(
        'UPDATE ingredients SET stock = $1 WHERE id = $2 RETURNING *',
        [nextStock, ingredientId],
      );

      await client.query(
        `INSERT INTO stock_movements (ingredient_id, type, qty, note, created_by)
         VALUES ($1, $2, $3, $4, $5)`,
        [ingredientId, dto.type, dto.qty, dto.note ?? null, userId],
      );

      const mapped = this.mapIngredient(updatedRes.rows[0]);
      if (mapped.isLow) {
        this.eventsGateway.emitStockLow({
          ingredientId: mapped.id,
          name: mapped.name,
          stock: mapped.stock,
          minStock: mapped.minStock,
          unit: mapped.unit,
        });
      }
      return mapped;
    });
  }

  async findRecipesByMenu(menuId: string) {
    const res = await this.db.query<RecipeRow>(
      `SELECT r.id, r.menu_id, r.ingredient_id, r.qty,
              i.name AS ingredient_name, i.unit AS ingredient_unit
       FROM recipes r
       INNER JOIN ingredients i ON i.id = r.ingredient_id
       WHERE r.menu_id = $1
       ORDER BY i.name ASC`,
      [menuId],
    );
    return res.rows.map((r) => ({
      id: r.id,
      menuId: r.menu_id,
      ingredientId: r.ingredient_id,
      ingredientName: r.ingredient_name,
      unit: r.ingredient_unit,
      qty: Number(r.qty),
    }));
  }

  async upsertRecipe(dto: UpsertRecipeDto) {
    const res = await this.db.query<RecipeRow>(
      `INSERT INTO recipes (menu_id, ingredient_id, qty)
       VALUES ($1, $2, $3)
       ON CONFLICT (menu_id, ingredient_id)
       DO UPDATE SET qty = EXCLUDED.qty
       RETURNING *`,
      [dto.menuId, dto.ingredientId, dto.qty],
    );
    const row = res.rows[0];
    return {
      id: row.id,
      menuId: row.menu_id,
      ingredientId: row.ingredient_id,
      qty: Number(row.qty),
    };
  }

  /**
   * Automatically deducts recipe ingredients for a paid order inside an existing transaction.
   * Clamps stock at 0 to respect CHECK (stock >= 0) and emits stock.low alerts when needed.
   */
  async deductStockForOrder(
    client: PoolClient,
    orderId: string,
    userId: string | null = null,
  ): Promise<void> {
    const neededRes = await client.query<OrderDeductionRow>(
      `SELECT r.ingredient_id, i.name AS ingredient_name, i.unit,
              SUM(r.qty * oi.qty) AS total_qty
       FROM order_items oi
       INNER JOIN recipes r ON r.menu_id = oi.menu_id
       INNER JOIN ingredients i ON i.id = r.ingredient_id
       WHERE oi.order_id = $1
       GROUP BY r.ingredient_id, i.name, i.unit`,
      [orderId],
    );

    for (const row of neededRes.rows) {
      const qtyToDeduct = Number(row.total_qty);
      if (qtyToDeduct <= 0) continue;

      const updated = await client.query<IngredientRow>(
        `UPDATE ingredients
         SET stock = GREATEST(0, stock - $1)
         WHERE id = $2
         RETURNING *`,
        [qtyToDeduct, row.ingredient_id],
      );

      await client.query(
        `INSERT INTO stock_movements (ingredient_id, type, qty, note, ref_order_id, created_by)
         VALUES ($1, 'out', $2, 'Auto-deduct order', $3, $4)`,
        [row.ingredient_id, qtyToDeduct, orderId, userId],
      );

      const ing = updated.rows[0];
      if (ing && Number(ing.stock) <= Number(ing.min_stock)) {
        this.eventsGateway.emitStockLow({
          ingredientId: ing.id,
          name: ing.name,
          stock: Number(ing.stock),
          minStock: Number(ing.min_stock),
          unit: ing.unit,
        });
      }
    }
  }
}
