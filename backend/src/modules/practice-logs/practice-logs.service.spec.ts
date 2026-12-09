import { NotFoundException } from '@nestjs/common';
import { PracticeLogsService } from './practice-logs.service';

describe('PracticeLogsService (Phase 4 Private Logs & Summary)', () => {
  let service: PracticeLogsService;
  let logRepo: Record<string, jest.Mock>;

  beforeEach(() => {
    logRepo = {
      create: jest.fn((v) => ({ id: 'log-1', ...v })),
      save: jest.fn((v) => Promise.resolve(v)),
      findOne: jest.fn(),
      remove: jest.fn(),
      createQueryBuilder: jest.fn(),
    };
    service = new PracticeLogsService(logRepo as any);
  });

  it('defaults practice log visibility to PRIVATE when not specified', async () => {
    logRepo.findOne.mockResolvedValueOnce({
      id: 'log-1',
      userId: 'user-1',
      practiceDate: '2026-12-09',
      durationMinutes: 25,
      visibility: 'PRIVATE',
      notes: 'Tập sáng nhẹ nhàng',
      style: null,
      program: null,
    });

    const created = await service.create('user-1', {
      practiceDate: '2026-12-09',
      durationMinutes: 25,
      notes: 'Tập sáng nhẹ nhàng',
    });

    expect(logRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ visibility: 'PRIVATE' }),
    );
    expect(created.visibility).toBe('PRIVATE');
  });

  it('blocks reading or deleting another user private practice log', async () => {
    logRepo.findOne.mockResolvedValueOnce(null);
    await expect(service.getMyLogDetail('user-1', 'log-of-user-2')).rejects.toThrow(
      NotFoundException,
    );

    logRepo.findOne.mockResolvedValueOnce(null);
    await expect(service.deleteMyLog('user-1', 'log-of-user-2')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('computes accurate totalSessions and totalMinutes matching persisted logs', async () => {
    const today = new Date().toISOString().slice(0, 10);
    const qb = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValueOnce([
        {
          practiceDate: today,
          durationMinutes: 20,
          styleId: 'style-1',
          style: { nameVi: 'Hatha Yoga' },
        },
        {
          practiceDate: today,
          durationMinutes: 35,
          styleId: 'style-1',
          style: { nameVi: 'Hatha Yoga' },
        },
        {
          practiceDate: '2025-01-01',
          durationMinutes: 15,
          styleId: null,
          style: null,
        },
      ]),
    };
    logRepo.createQueryBuilder.mockReturnValueOnce(qb);

    const summary = await service.getMySummary('user-1', {});
    expect(summary.totalSessions).toBe(3);
    expect(summary.totalMinutes).toBe(70);
    expect(summary.currentWeekSessions).toBe(2);
    expect(summary.currentWeekMinutes).toBe(55);
    expect(summary.byStyle).toHaveLength(2);
  });
});
