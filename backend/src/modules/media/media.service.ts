import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import {
  ALLOWED_IMAGE_MIME_TO_EXT,
  MAX_IMAGE_UPLOAD_BYTES,
} from '../../common/utils/media-validation.util';
import { PresignImageUploadDto } from './dto/media.dto';

const STORAGE_KEY_PATTERN =
  /^uploads\/(avatar|pose|post|certificate|studio)\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

@Injectable()
export class MediaService {
  private readonly s3Client: S3Client;
  private readonly bucket: string;
  private readonly publicBaseUrl: string;

  constructor(private readonly configService: ConfigService) {
    const endpoint = this.configService.get<string>(
      'STORAGE_ENDPOINT',
      'http://localhost:9000',
    );
    const region = this.configService.get<string>('STORAGE_REGION', 'us-east-1');
    const accessKeyId = this.configService.get<string>(
      'STORAGE_ACCESS_KEY',
      'yoga_minio',
    );
    const secretAccessKey = this.configService.get<string>(
      'STORAGE_SECRET_KEY',
      'yoga_minio_password',
    );

    this.bucket = this.configService.get<string>('STORAGE_BUCKET', 'yoga-media');
    this.publicBaseUrl = this.configService
      .get<string>('STORAGE_PUBLIC_BASE_URL', `${endpoint}/${this.bucket}`)
      .replace(/\/$/, '');

    this.s3Client = new S3Client({
      region,
      endpoint,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
    });
  }

  async createImagePresignedUpload(userId: string, dto: PresignImageUploadDto) {
    const ext = ALLOWED_IMAGE_MIME_TO_EXT[dto.contentType];
    if (!ext) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Chỉ hỗ trợ định dạng ảnh JPEG, PNG hoặc WebP trong MVP',
      });
    }

    if (dto.sizeBytes <= 0 || dto.sizeBytes > MAX_IMAGE_UPLOAD_BYTES) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Dung lượng ảnh không hợp lệ (tối đa 5MB)',
      });
    }

    const now = new Date();
    const yyyy = String(now.getUTCFullYear());
    const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
    // Always generate random UUID object key, never trust client filename
    const storageKey = `uploads/${dto.purpose}/${yyyy}/${mm}/${randomUUID()}.${ext}`;
    const expiresInSeconds = 300;

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: storageKey,
      ContentType: dto.contentType,
      ContentLength: dto.sizeBytes,
      Metadata: {
        uploadedBy: userId,
        purpose: dto.purpose,
      },
    });

    const uploadUrl = await getSignedUrl(this.s3Client, command, {
      expiresIn: expiresInSeconds,
    });

    return {
      uploadUrl,
      method: 'PUT',
      storageKey,
      contentType: dto.contentType,
      expiresInSeconds,
    };
  }

  confirmUpload(storageKey: string) {
    if (!STORAGE_KEY_PATTERN.test(storageKey)) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'storageKey không hợp lệ',
      });
    }

    return {
      confirmed: true,
      storageKey,
      publicUrl: this.resolvePublicUrl(storageKey),
    };
  }

  resolvePublicUrl(storageKey: string | null): string | null {
    if (!storageKey) {
      return null;
    }
    return `${this.publicBaseUrl}/${storageKey.replace(/^\//, '')}`;
  }
}
