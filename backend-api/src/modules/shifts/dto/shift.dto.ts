import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class CreateShiftDto {
  @IsDateString()
  date!: string;

  @IsIn(['pagi', 'malam'])
  type!: 'pagi' | 'malam';

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(4)
  slotCount?: number;

  @IsString()
  @Matches(/^\d{2}:\d{2}(:\d{2})?$/, { message: 'Format waktu HH:mm' })
  startTime!: string;

  @IsString()
  @Matches(/^\d{2}:\d{2}(:\d{2})?$/, { message: 'Format waktu HH:mm' })
  endTime!: string;
}

export class AssignShiftDto {
  @IsUUID()
  userId!: string;
}

export class ClockInDto {
  @IsOptional()
  @IsUUID()
  shiftId?: string;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsString()
  qrToken?: string;

  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;
}

export class ClockOutDto {
  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsString()
  qrToken?: string;

  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;
}

export class UpdateAttendanceQrConfigDto {
  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  cafeLat?: number | null;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  cafeLng?: number | null;

  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(5000)
  radiusMeters?: number;

  @IsOptional()
  @IsBoolean()
  requireQrGps?: boolean;
}

export class CreateShiftRequestDto {
  @IsDateString()
  date!: string;

  @IsIn(['pagi', 'malam', 'libur'])
  shiftType!: 'pagi' | 'malam' | 'libur';

  @IsOptional()
  @IsString()
  note?: string;
}

export class UpdateShiftRequestStatusDto {
  @IsIn(['approved', 'rejected'])
  status!: 'approved' | 'rejected';
}

export class UpdateShiftWindowDto {
  @IsString()
  @Matches(/^\d{4}-\d{2}$/, { message: 'Format bulan YYYY-MM' })
  month!: string;

  @IsIn(['auto', 'open', 'closed'])
  mode!: 'auto' | 'open' | 'closed';

  @IsOptional()
  @IsDateString()
  openAt?: string | null;

  @IsOptional()
  @IsDateString()
  closeAt?: string | null;
}
