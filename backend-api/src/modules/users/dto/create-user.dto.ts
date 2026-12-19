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

export class CreateUserDto {
  @IsString()
  @Length(2, 100)
  name!: string;

  @IsIn(['owner', 'manager', 'kasir', 'barista'])
  role!: UserRole;

  @IsString()
  @Length(8, 20)
  phone!: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsString()
  @Matches(/^\d{6}$/, { message: 'PIN must be 6 digits' })
  pin!: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
