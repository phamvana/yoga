import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator';
import { MAX_IMAGE_UPLOAD_BYTES } from '../../../common/utils/media-validation.util';

export type ImageUploadPurpose = 'avatar' | 'pose' | 'post' | 'certificate' | 'studio';

export class PresignImageUploadDto {
  @ApiProperty({ enum: ['avatar', 'pose', 'post', 'certificate', 'studio'] })
  @IsIn(['avatar', 'pose', 'post', 'certificate', 'studio'])
  purpose: ImageUploadPurpose;

  @ApiProperty({ enum: ['image/jpeg', 'image/png', 'image/webp'], example: 'image/webp' })
  @IsIn(['image/jpeg', 'image/png', 'image/webp'])
  contentType: 'image/jpeg' | 'image/png' | 'image/webp';

  @ApiProperty({ description: 'Dung lượng tệp ảnh (byte), tối đa 5MB', example: 245000 })
  @IsInt()
  @Min(1)
  @Max(MAX_IMAGE_UPLOAD_BYTES)
  sizeBytes: number;
}

export class ConfirmMediaUploadDto {
  @ApiProperty({ example: 'uploads/pose/2026/12/uuid.webp' })
  @IsString()
  @IsNotEmpty()
  storageKey: string;
}
