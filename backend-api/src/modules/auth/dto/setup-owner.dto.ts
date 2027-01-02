import {
  IsEmail,
  IsOptional,
  IsString,
  Length,
  Matches,
} from 'class-validator';

export class SetupOwnerDto {
  @IsString()
  @Length(2, 100)
  name!: string;

  @IsString()
  @Length(6, 20)
  @Matches(/^[0-9+]+$/, { message: 'Nomor HP hanya boleh berisi angka atau +' })
  phone!: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsString()
  @Length(6, 6, { message: 'PIN harus 6 digit' })
  @Matches(/^[0-9]+$/, { message: 'PIN hanya boleh berisi angka' })
  pin!: string;
}
