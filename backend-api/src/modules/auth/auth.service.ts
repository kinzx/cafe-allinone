import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { SetupOwnerDto } from './dto/setup-owner.dto';
import { JwtPayload } from './jwt.strategy';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async getSetupStatus(): Promise<{ needsSetup: boolean }> {
    const count = await this.usersService.countUsers();
    return { needsSetup: count === 0 };
  }

  async setupOwner(dto: SetupOwnerDto) {
    const owner = await this.usersService.createInitialOwner(dto);
    const payload: JwtPayload = { sub: owner.id, role: owner.role };
    const token = await this.jwtService.signAsync(payload);

    return {
      token,
      user: {
        id: owner.id,
        name: owner.name,
        role: owner.role,
        phone: owner.phone,
        active: owner.active,
      },
    };
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByPhoneWithPin(dto.phone);
    if (!user || !user.active) {
      throw new UnauthorizedException('Nomor HP atau PIN salah');
    }

    const isPinValid = await bcrypt.compare(dto.pin, user.pin_hash);
    if (!isPinValid) {
      throw new UnauthorizedException('Nomor HP atau PIN salah');
    }

    const payload: JwtPayload = { sub: user.id, role: user.role };
    const token = await this.jwtService.signAsync(payload);

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
        phone: user.phone,
        active: user.active,
      },
    };
  }
}
