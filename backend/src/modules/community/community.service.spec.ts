import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { MediaService } from '../media/media.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CommunityService } from './community.service';

describe('CommunityService (Phase 5 Privacy, Blocks & Reports)', () => {
  let service: CommunityService;
  let postRepo: Record<string, jest.Mock>;
  let followRepo: Record<string, jest.Mock>;
  let blockRepo: Record<string, jest.Mock>;
  let userRepo: Record<string, jest.Mock>;
  let reportRepo: Record<string, jest.Mock>;
  let dataSource: { transaction: jest.Mock; query: jest.Mock };

  beforeEach(() => {
    postRepo = { findOne: jest.fn(), save: jest.fn() };
    followRepo = { findOne: jest.fn(), save: jest.fn(), delete: jest.fn() };
    blockRepo = { count: jest.fn(), delete: jest.fn() };
    userRepo = { findOne: jest.fn() };
    reportRepo = { create: jest.fn((v) => v), save: jest.fn((v) => v) };
    dataSource = { transaction: jest.fn(), query: jest.fn() };

    service = new CommunityService(
      dataSource as unknown as DataSource,
      postRepo as any,
      {} as any,
      {} as any,
      {} as any,
      followRepo as any,
      blockRepo as any,
      reportRepo as any,
      userRepo as any,
      { resolvePublicUrl: jest.fn(() => null) } as unknown as MediaService,
      { createNotification: jest.fn() } as unknown as NotificationsService,
    );
  });

  it('prevents blocked users from viewing or liking posts', async () => {
    postRepo.findOne.mockResolvedValueOnce({
      id: 'post-1',
      userId: 'user-2',
      visibility: 'PUBLIC',
      status: 'ACTIVE',
      deletedAt: null,
      author: { id: 'user-2', status: 'ACTIVE', deletedAt: null },
    });
    blockRepo.count.mockResolvedValueOnce(1);

    await expect(service.getPostDetail('user-1', 'post-1')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('prevents viewing another user PRIVATE or FOLLOWERS-only post without following', async () => {
    postRepo.findOne.mockResolvedValueOnce({
      id: 'post-priv',
      userId: 'user-2',
      visibility: 'PRIVATE',
      status: 'ACTIVE',
      deletedAt: null,
      author: { id: 'user-2', status: 'ACTIVE', deletedAt: null },
    });
    blockRepo.count.mockResolvedValueOnce(0);

    await expect(service.getPostDetail('user-1', 'post-priv')).rejects.toThrow(
      ForbiddenException,
    );

    postRepo.findOne.mockResolvedValueOnce({
      id: 'post-fol',
      userId: 'user-2',
      visibility: 'FOLLOWERS',
      status: 'ACTIVE',
      deletedAt: null,
      author: { id: 'user-2', status: 'ACTIVE', deletedAt: null },
    });
    blockRepo.count.mockResolvedValueOnce(0);
    followRepo.findOne.mockResolvedValueOnce(null);

    await expect(service.getPostDetail('user-1', 'post-fol')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('severs mutual follows when blocking a user and forbids self-block', async () => {
    await expect(service.blockUser('user-1', 'user-1')).rejects.toThrow(
      BadRequestException,
    );

    const manager = {
      findOne: jest.fn().mockResolvedValueOnce(null),
      create: jest.fn((_entity, v) => v),
      save: jest.fn().mockResolvedValue({}),
      delete: jest.fn().mockResolvedValue({}),
    };
    dataSource.transaction.mockImplementationOnce(async (cb) => cb(manager));

    const res = await service.blockUser('user-1', 'user-2');
    expect(res.blocked).toBe(true);
    expect(manager.delete).toHaveBeenCalledTimes(2);
  });

  it('rejects reporting a nonexistent polymorphic target with 404', async () => {
    dataSource.query.mockResolvedValueOnce([]);

    await expect(
      service.createReport('user-1', {
        targetType: 'POST',
        targetId: '11111111-1111-4111-8111-111111111111',
        reason: 'SPAM',
      }),
    ).rejects.toThrow(NotFoundException);
  });
});
