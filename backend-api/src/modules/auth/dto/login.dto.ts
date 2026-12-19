import { IsString, Length, Matches } from 'class-validator';

export class LoginDto {
  @IsString()
  @Length(8, 20)
  phone!: string;

  @IsString()
  @Matches(/^\d{6}$/, { message: 'PIN must be 6 digits' })
  pin!: string;
}
