import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { assertAllowedVideoEmbedUrl } from '../../common/utils/media-validation.util';
import { MediaService } from './media.service';

describe('MediaService & Video Embed Security (Phase 3)', () => {
  let service: MediaService;

  beforeEach(() => {
    const configService = {
      get: jest.fn((key: string, def?: string) => def),
    } as unknown as ConfigService;

    service = new MediaService(configService);
  });

  it('generates randomized UUID storageKey without client filename and returns presigned PUT URL', async () => {
    const res = await service.createImagePresignedUpload('user-1', {
      purpose: 'pose',
      contentType: 'image/webp',
      sizeBytes: 120_000,
    });

    expect(res.method).toBe('PUT');
    expect(res.storageKey).toMatch(/^uploads\/pose\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.webp$/);
    expect(res.uploadUrl).toContain('yoga-media');
  });

  it('rejects non-image MIME types and oversized files', async () => {
    await expect(
      service.createImagePresignedUpload('user-1', {
        purpose: 'pose',
        contentType: 'video/mp4' as any,
        sizeBytes: 1000,
      }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.createImagePresignedUpload('user-1', {
        purpose: 'pose',
        contentType: 'image/jpeg',
        sizeBytes: 10 * 1024 * 1024,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('enforces strict HTTPS allowlist for YouTube and Vimeo embed URLs', () => {
    expect(
      assertAllowedVideoEmbedUrl('YOUTUBE', 'https://www.youtube.com/watch?v=abc123'),
    ).toBe('https://www.youtube.com/watch?v=abc123');
    expect(
      assertAllowedVideoEmbedUrl('VIMEO', 'https://player.vimeo.com/video/123456'),
    ).toBe('https://player.vimeo.com/video/123456');

    expect(() =>
      assertAllowedVideoEmbedUrl('YOUTUBE', 'http://www.youtube.com/watch?v=abc123'),
    ).toThrow(BadRequestException);
    expect(() =>
      assertAllowedVideoEmbedUrl('YOUTUBE', 'https://evil.example.com/phish'),
    ).toThrow(BadRequestException);
    expect(() =>
      assertAllowedVideoEmbedUrl('VIMEO', 'javascript:alert(1)'),
    ).toThrow(BadRequestException);
  });
});
