import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { MediaService } from '../media/media.service';
import { LearningService } from './learning.service';

describe('LearningService (Phase 4 Programs, Enrollment & Progress)', () => {
  let service: LearningService;
  let programRepo: Record<string, jest.Mock>;
  let lessonRepo: Record<string, jest.Mock>;
  let programLessonRepo: Record<string, jest.Mock>;
  let enrollmentRepo: Record<string, jest.Mock>;
  let progressRepo: Record<string, jest.Mock>;

  beforeEach(() => {
    programRepo = { findOne: jest.fn() };
    lessonRepo = { findOne: jest.fn() };
    programLessonRepo = { find: jest.fn() };
    enrollmentRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn((v) => v),
      save: jest.fn((v) => Promise.resolve(v)),
    };
    progressRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn((v) => v),
      save: jest.fn((v) => Promise.resolve(v)),
    };

    service = new LearningService(
      programRepo as any,
      lessonRepo as any,
      programLessonRepo as any,
      enrollmentRepo as any,
      progressRepo as any,
      { findOne: jest.fn(), save: jest.fn(), delete: jest.fn() } as any,
      { findOne: jest.fn(), save: jest.fn(), delete: jest.fn() } as any,
      { resolvePublicUrl: jest.fn(() => null) } as unknown as MediaService,
    );
  });

  it('rejects enrolling into an unapproved program', async () => {
    programRepo.findOne.mockResolvedValueOnce({
      id: 'prog-1',
      reviewStatus: 'PENDING',
    });

    await expect(service.enrollProgram('user-1', 'prog-1')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('forbids recording progress for a lesson when user is not enrolled in its program', async () => {
    lessonRepo.findOne.mockResolvedValueOnce({
      id: 'lesson-1',
      reviewStatus: 'APPROVED',
    });
    programLessonRepo.find.mockResolvedValueOnce([
      {
        programId: 'prog-1',
        lessonId: 'lesson-1',
        program: { id: 'prog-1', reviewStatus: 'APPROVED' },
      },
    ]);
    enrollmentRepo.find.mockResolvedValueOnce([]);

    await expect(
      service.updateLessonProgress('user-1', 'lesson-1', {
        status: 'COMPLETED',
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('saves progress and marks program enrollment COMPLETED when all required lessons finish', async () => {
    lessonRepo.findOne.mockResolvedValueOnce({
      id: 'lesson-1',
      reviewStatus: 'APPROVED',
    });
    programLessonRepo.find
      .mockResolvedValueOnce([
        {
          programId: 'prog-1',
          lessonId: 'lesson-1',
          program: { id: 'prog-1', reviewStatus: 'APPROVED' },
        },
      ])
      .mockResolvedValueOnce([
        {
          programId: 'prog-1',
          lessonId: 'lesson-1',
          isRequired: true,
          lesson: { id: 'lesson-1', reviewStatus: 'APPROVED' },
        },
      ]);

    const enrollment = {
      id: 'enr-1',
      userId: 'user-1',
      programId: 'prog-1',
      status: 'ACTIVE',
      completedAt: null,
    };
    enrollmentRepo.find.mockResolvedValueOnce([enrollment]);
    progressRepo.findOne.mockResolvedValueOnce(null);
    progressRepo.find.mockResolvedValueOnce([
      { userId: 'user-1', lessonId: 'lesson-1', status: 'COMPLETED' },
    ]);

    const saved = await service.updateLessonProgress('user-1', 'lesson-1', {
      status: 'COMPLETED',
      lastPositionSeconds: 900,
    });

    expect(saved.status).toBe('COMPLETED');
    expect(saved.progressPercent).toBe(100);
    expect(enrollment.status).toBe('COMPLETED');
    expect(enrollmentRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'COMPLETED' }),
    );
  });
});
