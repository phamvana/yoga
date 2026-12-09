import { BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AdminYogaService } from './admin-yoga.service';

describe('AdminYogaService (Phase 3 Editorial Approval & Audit)', () => {
  let service: AdminYogaService;
  let poseRepo: Record<string, jest.Mock>;
  let auditRepo: Record<string, jest.Mock>;

  beforeEach(() => {
    poseRepo = {
      findOne: jest.fn(),
      save: jest.fn((v) => Promise.resolve(v)),
      find: jest.fn(),
    };
    auditRepo = {
      create: jest.fn((v) => v),
      save: jest.fn((v) => Promise.resolve(v)),
    };

    service = new AdminYogaService(
      { transaction: jest.fn() } as unknown as DataSource,
      { findOne: jest.fn(), save: jest.fn(), create: jest.fn((v) => v) } as any,
      { findOne: jest.fn(), save: jest.fn(), create: jest.fn((v) => v) } as any,
      poseRepo as any,
      auditRepo as any,
    );
  });

  it('approves a pending pose, sets publishedAt, and records audit log', async () => {
    poseRepo.findOne.mockResolvedValueOnce({
      id: 'pose-1',
      reviewStatus: 'PENDING',
      publishedAt: null,
      reviewedBy: null,
    });

    const result = await service.approveContent('editor-1', 'pose', 'pose-1');

    expect(result.reviewStatus).toBe('APPROVED');
    expect(result.publishedAt).toBeInstanceOf(Date);
    expect(auditRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        actorUserId: 'editor-1',
        action: 'CONTENT_APPROVED',
        entityId: 'pose-1',
      }),
    );
  });

  it('rejects a pose with reason and records audit log', async () => {
    poseRepo.findOne.mockResolvedValueOnce({
      id: 'pose-2',
      reviewStatus: 'PENDING',
      reviewedBy: null,
    });

    const result = await service.rejectContent(
      'editor-1',
      'pose',
      'pose-2',
      'Thiếu lưu ý an toàn',
    );

    expect(result.reviewStatus).toBe('REJECTED');
    expect(result.reason).toBe('Thiếu lưu ý an toàn');
    expect(auditRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'CONTENT_REJECTED',
        metadata: expect.objectContaining({ reason: 'Thiếu lưu ý an toàn' }),
      }),
    );
  });

  it('blocks creating a pose with disallowed external video domain', async () => {
    poseRepo.findOne.mockResolvedValueOnce(null);

    await expect(
      service.createPose('editor-1', {
        nameVi: 'Tư thế thử',
        slug: 'tu-the-thu',
        description: 'Mô tả',
        instructions: 'Hướng dẫn',
        precautions: 'Lưu ý an toàn',
        difficultyLevel: 'BEGINNER',
        media: [
          {
            mediaType: 'VIDEO',
            externalProvider: 'YOUTUBE',
            externalUrl: 'https://malicious.site/video.mp4',
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
