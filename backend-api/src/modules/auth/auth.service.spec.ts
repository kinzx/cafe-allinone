import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: jest.Mocked<
    Pick<
      UsersService,
      'findByPhoneWithPin' | 'countUsers' | 'createInitialOwner'
    >
  >;
  let jwtService: jest.Mocked<Pick<JwtService, 'signAsync'>>;

  beforeEach(() => {
    usersService = {
      findByPhoneWithPin: jest.fn(),
      countUsers: jest.fn(),
      createInitialOwner: jest.fn(),
    };
    jwtService = {
      signAsync: jest.fn().mockResolvedValue('mock-jwt-token'),
    };
    authService = new AuthService(
      usersService as unknown as UsersService,
      jwtService as unknown as JwtService,
    );
  });

  it('reports needsSetup true when no users exist', async () => {
    usersService.countUsers.mockResolvedValue(0);
    await expect(authService.getSetupStatus()).resolves.toEqual({
      needsSetup: true,
    });
  });

  it('reports needsSetup false when users already exist', async () => {
    usersService.countUsers.mockResolvedValue(1);
    await expect(authService.getSetupStatus()).resolves.toEqual({
      needsSetup: false,
    });
  });

  it('creates initial owner and returns token on first-run setup', async () => {
    usersService.createInitialOwner.mockResolvedValue({
      id: 'owner-1',
      name: 'Owner Cafe',
      role: 'owner',
      phone: '081234567890',
      email: null,
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await authService.setupOwner({
      name: 'Owner Cafe',
      phone: '081234567890',
      pin: '654321',
    });

    expect(result.token).toBe('mock-jwt-token');
    expect(result.user.role).toBe('owner');
    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: 'owner-1',
      role: 'owner',
    });
  });

  it('returns token and user when phone and PIN are valid', async () => {
    const pinHash = await bcrypt.hash('123456', 4);
    usersService.findByPhoneWithPin.mockResolvedValue({
      id: 'user-1',
      name: 'Kasir 1',
      role: 'kasir',
      phone: '081100000003',
      email: null,
      pin_hash: pinHash,
      active: true,
      created_at: new Date(),
      updated_at: new Date(),
    });

    const result = await authService.login({
      phone: '081100000003',
      pin: '123456',
    });

    expect(result.token).toBe('mock-jwt-token');
    expect(result.user).toEqual({
      id: 'user-1',
      name: 'Kasir 1',
      role: 'kasir',
      phone: '081100000003',
      active: true,
    });
    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: 'user-1',
      role: 'kasir',
    });
  });

  it('throws UnauthorizedException when PIN is wrong', async () => {
    const pinHash = await bcrypt.hash('123456', 4);
    usersService.findByPhoneWithPin.mockResolvedValue({
      id: 'user-1',
      name: 'Kasir 1',
      role: 'kasir',
      phone: '081100000003',
      email: null,
      pin_hash: pinHash,
      active: true,
      created_at: new Date(),
      updated_at: new Date(),
    });

    await expect(
      authService.login({ phone: '081100000003', pin: '000000' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('throws UnauthorizedException when user is inactive or missing', async () => {
    usersService.findByPhoneWithPin.mockResolvedValue(null);

    await expect(
      authService.login({ phone: '081100000003', pin: '123456' }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
