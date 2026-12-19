export interface MenuCategoryEntity {
  id: string;
  name: string;
  sort: number;
  active: boolean;
}

export interface MenuEntity {
  id: string;
  categoryId: string | null;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CategoryWithMenus extends MenuCategoryEntity {
  menus: MenuEntity[];
}
