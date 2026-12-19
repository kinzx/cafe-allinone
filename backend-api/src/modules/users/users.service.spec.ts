import { NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let usersService: UsersService;
  let db: { query: jest.Mock };

  beforeEach(() => {
    db = { query: jest.fn() };
    usersService = new UsersService(db as unknown as DatabaseService);
  });

  it('throws NotFoundException when user does not exist', async () => {
    db.query.mockResolvedValue({ rows: [] });

    await expect(usersService.findById('missing-id')).rejects.toThrow(
      NotFoundException,
    );
  });
});
