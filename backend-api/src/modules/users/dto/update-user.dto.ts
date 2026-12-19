import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Length,
  Matches,
} from 'class-validator';
import { UserRole } from '../../../common/decorators/roles.decorator';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @Length(2, 100)
  name?: string;

  @IsOptional()
  @IsIn(['owner', 'manager', 'kasir', 'barista'])
  role?: UserRole;

  @IsOptional()
  @IsString()
  @Length(8, 20)
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{6}$/, { message: 'PIN must be 6 digits' })
  pin?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
