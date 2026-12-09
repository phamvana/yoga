import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { UsersService } from './users.service';

describe('UsersService (Phase 2 Profile, Privacy & Account Deletion)', () => {
  let service: UsersService;
  let userRepo: Record<string, jest.Mock>;
  let profileRepo: Record<string, jest.Mock>;
  let deviceRepo: Record<string, jest.Mock>;
  let dataSource: { transaction: jest.Mock };

  beforeEach(() => {
    userRepo = {
      findOne: jest.fn(),
    };
    profileRepo = {
      save: jest.fn(),
      create: jest.fn((v) => v),
    };
    deviceRepo = {
      findOne: jest.fn(),
      save: jest.fn(),
      create: jest.fn((v) => v),
      remove: jest.fn(),
    };
    dataSource = {
      transaction: jest.fn(),
    };

    service = new UsersService(
      dataSource as unknown as DataSource,
      userRepo as any,
      profileRepo as any,
      deviceRepo as any,
    );
  });

  it('blocks other users from reading a PRIVATE profile', async () => {
    userRepo.findOne.mockResolvedValueOnce({
      id: 'user-2',
      email: 'private@example.com',
      displayName: 'Lan',
      status: 'ACTIVE',
      deletedAt: null,
      profile: {
        privacySettings: {
          profileVisibility: 'PRIVATE',
          practiceLogVisibility: 'PRIVATE',
        },
      },
    });

    await expect(service.getPublicProfile('user-2', 'user-1')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('returns safe public fields without email or privacySettings', async () => {
    userRepo.findOne.mockResolvedValueOnce({
      id: 'user-2',
      email: 'secret@example.com',
      username: 'lan_yoga',
      displayName: 'Lan',
      avatarUrl: null,
      countryCode: 'VN',
      status: 'ACTIVE',
      deletedAt: null,
      userRoles: [{ role: { name: 'USER' } }],
      profile: {
        bio: 'Hatha Yoga',
        city: 'Hà Nội',
        experienceLevel: 'BASIC',
        goals: ['flexibility'],
        preferredStyles: ['hatha-yoga'],
        privacySettings: {
          profileVisibility: 'PUBLIC',
          practiceLogVisibility: 'PRIVATE',
        },
      },
    });

    const result = await service.getPublicProfile('user-2', 'user-1');
    expect(result.displayName).toBe('Lan');
    expect((result as Record<string, unknown>).email).toBeUndefined();
    expect((result as Record<string, unknown>).privacySettings).toBeUndefined();
  });

  it('blocks removing a device owned by another user', async () => {
    deviceRepo.findOne.mockResolvedValueOnce(null);

    await expect(service.removeDevice('user-1', 'device-of-user-2')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('revokes sessions, unlinks providers, anonymizes user, and audits on account deletion', async () => {
    const existingUser = {
      id: 'user-1',
      email: 'user1@example.com',
      username: 'user1',
      displayName: 'Minh',
      avatarUrl: 'https://cdn.example.com/a.jpg',
      status: 'ACTIVE',
      deletedAt: null,
    };

    const manager = {
      findOne: jest.fn().mockResolvedValueOnce(existingUser),
      update: jest.fn().mockResolvedValue({}),
      delete: jest.fn().mockResolvedValue({}),
      save: jest.fn().mockImplementation(async (_entity, value) => value ?? _entity),
      create: jest.fn((_entity, value) => value),
    };
    dataSource.transaction.mockImplementationOnce(async (cb) => cb(manager));

    await service.requestAccountDeletion('user-1', 'Không còn nhu cầu sử dụng');

    expect(manager.update).toHaveBeenCalledTimes(2); // sessions revoked + profile cleared
    expect(manager.delete).toHaveBeenCalledTimes(2); // devices + auth_providers
    expect(existingUser.status).toBe('PENDING_DELETION');
    expect(existingUser.email).toBeNull();
    expect(existingUser.username).toBeNull();
    expect(existingUser.deletedAt).toBeInstanceOf(Date);
    expect(manager.create).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        actorUserId: 'user-1',
        action: 'ACCOUNT_DELETION_REQUESTED',
      }),
    );
  });
});
