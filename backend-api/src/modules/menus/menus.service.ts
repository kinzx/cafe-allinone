import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { CreateMenuDto } from './dto/create-menu.dto';
import { ImportMenusDto } from './dto/import-menus.dto';
import { UpdateMenuDto } from './dto/update-menu.dto';
import {
  CategoryWithMenus,
  MenuCategoryEntity,
  MenuEntity,
} from './entities/menu.entity';

export interface ImportMenusResult {
  created: number;
  updated: number;
  skipped: number;
  categoriesCreated: number;
  totalProcessed: number;
}

interface CategoryRow {
  id: string;
  name: string;
  sort: number;
  active: boolean;
}

interface MenuRow {
  id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  price: string;
  image_url: string | null;
  active: boolean;
  created_at: Date;
  updated_at: Date;
}

@Injectable()
export class MenusService {
  constructor(private readonly db: DatabaseService) {}

  private mapCategory(row: CategoryRow): MenuCategoryEntity {
    return {
      id: row.id,
      name: row.name,
      sort: row.sort,
      active: row.active,
    };
  }

  private mapMenu(row: MenuRow): MenuEntity {
    return {
      id: row.id,
      categoryId: row.category_id,
      name: row.name,
      description: row.description,
      price: Number(row.price),
      imageUrl: row.image_url,
      active: row.active,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async findAllCategories(
    includeInactive = false,
  ): Promise<MenuCategoryEntity[]> {
    const whereClause = includeInactive ? '' : 'WHERE active = TRUE';
    const result = await this.db.query<CategoryRow>(
      `SELECT id, name, sort, active FROM menu_categories ${whereClause} ORDER BY sort ASC, name ASC`,
    );
    return result.rows.map((row) => this.mapCategory(row));
  }

  async createCategory(dto: CreateCategoryDto): Promise<MenuCategoryEntity> {
    const result = await this.db.query<CategoryRow>(
      `INSERT INTO menu_categories (name, sort, active)
       VALUES ($1, $2, $3)
       RETURNING id, name, sort, active`,
      [dto.name, dto.sort ?? 0, dto.active ?? true],
    );
    return this.mapCategory(result.rows[0]);
  }

  async findAllMenus(includeInactive = false): Promise<MenuEntity[]> {
    const whereClause = includeInactive ? '' : 'WHERE active = TRUE';
    const result = await this.db.query<MenuRow>(
      `SELECT id, category_id, name, description, price, image_url, active, created_at, updated_at
       FROM menus ${whereClause}
       ORDER BY name ASC`,
    );
    return result.rows.map((row) => this.mapMenu(row));
  }

  async findMenuById(id: string): Promise<MenuEntity> {
    const result = await this.db.query<MenuRow>(
      `SELECT id, category_id, name, description, price, image_url, active, created_at, updated_at
       FROM menus WHERE id = $1`,
      [id],
    );
    const row = result.rows[0];
    if (!row) {
      throw new NotFoundException('Menu tidak ditemukan');
    }
    return this.mapMenu(row);
  }

  async createMenu(dto: CreateMenuDto): Promise<MenuEntity> {
    const result = await this.db.query<MenuRow>(
      `INSERT INTO menus (category_id, name, description, price, image_url, active)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, category_id, name, description, price, image_url, active, created_at, updated_at`,
      [
        dto.categoryId ?? null,
        dto.name,
        dto.description ?? null,
        dto.price,
        dto.imageUrl ?? null,
        dto.active ?? true,
      ],
    );
    return this.mapMenu(result.rows[0]);
  }

  async updateMenu(id: string, dto: UpdateMenuDto): Promise<MenuEntity> {
    const existing = await this.findMenuById(id);

    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (dto.categoryId !== undefined) {
      fields.push(`category_id = $${paramIndex++}`);
      values.push(dto.categoryId);
    }
    if (dto.name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      values.push(dto.name);
    }
    if (dto.description !== undefined) {
      fields.push(`description = $${paramIndex++}`);
      values.push(dto.description);
    }
    if (dto.price !== undefined) {
      fields.push(`price = $${paramIndex++}`);
      values.push(dto.price);
    }
    if (dto.imageUrl !== undefined) {
      fields.push(`image_url = $${paramIndex++}`);
      values.push(dto.imageUrl);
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

    const result = await this.db.query<MenuRow>(
      `UPDATE menus SET ${fields.join(', ')} WHERE id = $${paramIndex}
       RETURNING id, category_id, name, description, price, image_url, active, created_at, updated_at`,
      values,
    );
    return this.mapMenu(result.rows[0]);
  }

  async getActiveCategoriesWithMenus(): Promise<CategoryWithMenus[]> {
    const [categories, menus] = await Promise.all([
      this.findAllCategories(false),
      this.findAllMenus(false),
    ]);

    const menusByCategory = new Map<string, MenuEntity[]>();
    for (const menu of menus) {
      if (!menu.categoryId) continue;
      const list = menusByCategory.get(menu.categoryId) ?? [];
      list.push(menu);
      menusByCategory.set(menu.categoryId, list);
    }

    return categories.map((category) => ({
      ...category,
      menus: menusByCategory.get(category.id) ?? [],
    }));
  }

  async importMenus(dto: ImportMenusDto): Promise<ImportMenusResult> {
    const mode = dto.mode ?? 'upsert';
    let created = 0;
    let updated = 0;
    let skipped = 0;
    let categoriesCreated = 0;

    await this.db.withTransaction(async (client) => {
      const catRes = await client.query<CategoryRow>(
        'SELECT id, name, sort, active FROM menu_categories',
      );
      const catByName = new Map<string, CategoryRow>();
      let maxSort = 0;
      for (const cat of catRes.rows) {
        catByName.set(cat.name.trim().toLowerCase(), cat);
        if (cat.sort > maxSort) maxSort = cat.sort;
      }

      const menuRes = await client.query<MenuRow>(
        'SELECT id, category_id, name, description, price, image_url, active, created_at, updated_at FROM menus',
      );
      const menuByName = new Map<string, MenuRow>();
      for (const menu of menuRes.rows) {
        menuByName.set(menu.name.trim().toLowerCase(), menu);
      }

      for (const row of dto.rows) {
        const cleanName = row.name.trim();
        if (!cleanName) {
          skipped += 1;
          continue;
        }

        let resolvedCategoryId: string | null = null;
        const rawCategory = row.category?.trim();
        if (rawCategory) {
          const catKey = rawCategory.toLowerCase();
          let cat = catByName.get(catKey);
          if (!cat) {
            maxSort += 1;
            const createdCat = await client.query<CategoryRow>(
              `INSERT INTO menu_categories (name, sort, active)
               VALUES ($1, $2, TRUE)
               RETURNING id, name, sort, active`,
              [rawCategory, maxSort],
            );
            cat = createdCat.rows[0];
            catByName.set(catKey, cat);
            categoriesCreated += 1;
          }
          resolvedCategoryId = cat.id;
        }

        const menuKey = cleanName.toLowerCase();
        const existing = menuByName.get(menuKey);

        if (existing) {
          if (mode === 'skip') {
            skipped += 1;
            continue;
          }

          const nextCategoryId =
            row.category !== undefined
              ? resolvedCategoryId
              : existing.category_id;
          const nextDescription =
            row.description !== undefined
              ? row.description?.trim() || null
              : existing.description;
          const nextImageUrl =
            row.imageUrl !== undefined
              ? row.imageUrl?.trim() || null
              : existing.image_url;
          const nextActive = row.active ?? existing.active;

          const updatedRes = await client.query<MenuRow>(
            `UPDATE menus
             SET category_id = $1,
                 name = $2,
                 description = $3,
                 price = $4,
                 image_url = $5,
                 active = $6,
                 updated_at = NOW()
             WHERE id = $7
             RETURNING id, category_id, name, description, price, image_url, active, created_at, updated_at`,
            [
              nextCategoryId,
              cleanName,
              nextDescription,
              row.price,
              nextImageUrl,
              nextActive,
              existing.id,
            ],
          );
          menuByName.set(menuKey, updatedRes.rows[0]);
          updated += 1;
        } else {
          const insertedRes = await client.query<MenuRow>(
            `INSERT INTO menus (category_id, name, description, price, image_url, active)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id, category_id, name, description, price, image_url, active, created_at, updated_at`,
            [
              resolvedCategoryId,
              cleanName,
              row.description?.trim() || null,
              row.price,
              row.imageUrl?.trim() || null,
              row.active ?? true,
            ],
          );
          menuByName.set(menuKey, insertedRes.rows[0]);
          created += 1;
        }
      }
    });

    return {
      created,
      updated,
      skipped,
      categoriesCreated,
      totalProcessed: dto.rows.length,
    };
  }
}
