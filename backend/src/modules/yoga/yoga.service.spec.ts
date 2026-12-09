import { BadRequestException, NotFoundException } from '@nestjs/common';
import { MediaService } from '../media/media.service';
import { YogaService } from './yoga.service';

describe('YogaService (Phase 3 Library & Saved Poses)', () => {
  let service: YogaService;
  let poseRepo: Record<string, jest.Mock>;
  let savedPoseRepo: Record<string, jest.Mock>;

  beforeEach(() => {
    poseRepo = {
      findOne: jest.fn(),
      createQueryBuilder: jest.fn(),
    };
    savedPoseRepo = {
      findOne: jest.fn(),
      save: jest.fn(),
      create: jest.fn((v) => v),
      delete: jest.fn(),
      createQueryBuilder: jest.fn(),
    };

    const mediaService = {
      resolvePublicUrl: jest.fn((key: string | null) =>
        key ? `https://cdn.example.com/${key}` : null,
      ),
    } as unknown as MediaService;

    service = new YogaService(
      { find: jest.fn() } as any,
      { find: jest.fn() } as any,
      poseRepo as any,
      savedPoseRepo as any,
      mediaService,
    );
  });

  it('rejects saving an unapproved pose with CONTENT_NOT_APPROVED', async () => {
    poseRepo.findOne.mockResolvedValueOnce({
      id: '11111111-1111-4111-8111-111111111111',
      reviewStatus: 'PENDING',
    });

    await expect(
      service.savePose('user-1', '11111111-1111-4111-8111-111111111111'),
    ).rejects.toThrow(BadRequestException);
    expect(savedPoseRepo.save).not.toHaveBeenCalled();
  });

  it('throws 404 when requesting detail of a non-approved or missing pose', async () => {
    poseRepo.findOne.mockResolvedValueOnce(null);

    await expect(
      service.getApprovedPoseDetail('tu-the-banh-xe-urdhva-dhanurasana'),
    ).rejects.toThrow(NotFoundException);

    expect(poseRepo.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          slug: 'tu-the-banh-xe-urdhva-dhanurasana',
          reviewStatus: 'APPROVED',
        },
      }),
    );
  });

  it('encodes and decodes cursor safely and rejects malformed cursors', () => {
    const encoded = service.encodeCursor({
      publishedAt: '2026-12-09T08:00:00.000Z',
      id: '11111111-1111-4111-8111-111111111111',
    });
    const decoded = service.decodeCursor(encoded);
    expect(decoded.id).toBe('11111111-1111-4111-8111-111111111111');

    expect(() => service.decodeCursor('not-valid-base64-json')).toThrow(
      BadRequestException,
    );
  });
});
