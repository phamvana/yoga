import { BadRequestException } from '@nestjs/common';
import { ExternalVideoProvider } from '../../modules/yoga/entities/pose-media.entity';

export const ALLOWED_IMAGE_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
]);

const VIMEO_HOSTS = new Set(['vimeo.com', 'www.vimeo.com', 'player.vimeo.com']);

export function assertAllowedVideoEmbedUrl(
  provider: ExternalVideoProvider,
  rawUrl: string,
): string {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new BadRequestException({
      code: 'VALIDATION_ERROR',
      message: 'Liên kết video không đúng định dạng URL',
    });
  }

  if (parsed.protocol !== 'https:') {
    throw new BadRequestException({
      code: 'VALIDATION_ERROR',
      message: 'Liên kết video nhúng phải sử dụng giao thức HTTPS',
    });
  }

  const host = parsed.hostname.toLowerCase();
  const allowedHosts = provider === 'YOUTUBE' ? YOUTUBE_HOSTS : VIMEO_HOSTS;

  if (!allowedHosts.has(host)) {
    throw new BadRequestException({
      code: 'VALIDATION_ERROR',
      message: `Liên kết video không thuộc danh sách domain hợp lệ cho ${provider}`,
    });
  }

  return parsed.toString();
}
