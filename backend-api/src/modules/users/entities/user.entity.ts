import { UserRole } from '../../../common/decorators/roles.decorator';

export interface UserEntity {
  id: string;
  name: string;
  role: UserRole;
  phone: string | null;
  email: string | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserWithPinRow {
  id: string;
  name: string;
  role: UserRole;
  phone: string | null;
  email: string | null;
  pin_hash: string;
  active: boolean;
  created_at: Date;
  updated_at: Date;
}
