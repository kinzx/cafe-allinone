import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let usersService: UsersService;
  let db: { query: jest.Mock; withTransaction: jest.Mock };

  beforeEach(() => {
    db = {
      query: jest.fn(),
      withTransaction: jest.fn(),
    };
    usersService = new UsersService(db as unknown as DatabaseService);
  });

  it('throws NotFoundException when user does not exist', async () => {
    db.query.mockResolvedValue({ rows: [] });

    await expect(usersService.findById('missing-id')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('throws BadRequestException when trying to delete own account', async () => {
    await expect(usersService.remove('owner-1', 'owner-1')).rejects.toThrow(
      BadRequestException,
    );
    expect(db.withTransaction).not.toHaveBeenCalled();
  });

  it('throws NotFoundException when deleting a missing user', async () => {
    db.query.mockResolvedValue({ rows: [] });

    await expect(usersService.remove('missing-id', 'owner-1')).rejects.toThrow(
      NotFoundException,
    );
    expect(db.withTransaction).not.toHaveBeenCalled();
  });

  it('detaches foreign keys and deletes user inside a transaction', async () => {
    const now = new Date();
    db.query.mockResolvedValue({
      rows: [
        {
          id: 'user-2',
          name: 'Kasir Lama',
          role: 'kasir',
          phone: '081100000099',
          email: null,
          active: true,
          created_at: now,
          updated_at: now,
        },
      ],
    });
    const clientQuery = jest.fn().mockResolvedValue({ rows: [] });
    db.withTransaction.mockImplementation(
      (cb: (client: { query: jest.Mock }) => Promise<unknown>) =>
        cb({ query: clientQuery }),
    );

    const result = await usersService.remove('user-2', 'owner-1');

    expect(result.deleted).toBe(true);
    expect(result.id).toBe('user-2');
    expect(clientQuery).toHaveBeenLastCalledWith(
      'DELETE FROM users WHERE id = $1',
      ['user-2'],
    );
  });
});
