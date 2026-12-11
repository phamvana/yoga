import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { ExperienceLevel } from '../../profiles/entities/user-profile.entity';
import {
  ExternalVideoProvider,
  PoseMediaType,
} from '../../yoga/entities/pose-media.entity';
import { CatalogStatus } from '../../yoga/entities/yoga-category.entity';
import { ReviewStatus } from '../../yoga/entities/yoga-pose.entity';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class CreateYogaCategoryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  parentId?: string;

  @ApiProperty({ example: 'Tư thế thăng bằng' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nameVi: string;

  @ApiProperty({ example: 'tu-the-thang-bang' })
  @IsString()
  @Matches(SLUG_REGEX, { message: 'Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang' })
  @MaxLength(180)
  slug: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional({ enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' })
  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE'])
  status?: CatalogStatus;
}

export class UpdateYogaCategoryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  parentId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(150)
  nameVi?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional({ enum: ['ACTIVE', 'INACTIVE'] })
  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE'])
  status?: CatalogStatus;
}

export class CreateYogaStyleDto {
  @ApiProperty({ example: 'Ashtanga Yoga' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  nameVi: string;

  @ApiProperty({ example: 'ashtanga-yoga' })
  @IsString()
  @Matches(SLUG_REGEX, { message: 'Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang' })
  @MaxLength(120)
  slug: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({ enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' })
  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE'])
  status?: CatalogStatus;
}

export class UpdateYogaStyleDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nameVi?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({ enum: ['ACTIVE', 'INACTIVE'] })
  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE'])
  status?: CatalogStatus;
}

export class PoseMediaInputDto {
  @ApiProperty({ enum: ['IMAGE', 'VIDEO'] })
  @IsIn(['IMAGE', 'VIDEO'])
  mediaType: PoseMediaType;

  @ApiPropertyOptional({ description: 'Bắt buộc nếu mediaType là IMAGE' })
  @IsOptional()
  @IsString()
  storageKey?: string;

  @ApiPropertyOptional({ enum: ['YOUTUBE', 'VIMEO'], description: 'Bắt buộc nếu mediaType là VIDEO nhúng' })
  @IsOptional()
  @IsIn(['YOUTUBE', 'VIMEO'])
  externalProvider?: ExternalVideoProvider;

  @ApiPropertyOptional({ description: 'Link HTTPS từ YouTube/Vimeo' })
  @IsOptional()
  @IsString()
  externalUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  thumbnailKey?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class CreateYogaPoseDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiProperty({ example: 'Tư thế Cái Cây' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  nameVi: string;

  @ApiPropertyOptional({ example: 'Vrikshasana' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  sanskritName?: string;

  @ApiProperty({ example: 'tu-the-cai-cay-vrikshasana' })
  @IsString()
  @Matches(SLUG_REGEX, { message: 'Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang' })
  @MaxLength(220)
  slug: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  instructions: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  benefits?: string;

  @ApiProperty({ description: 'Bắt buộc có lưu ý an toàn chuyên môn' })
  @IsString()
  @IsNotEmpty()
  precautions: string;

  @ApiProperty({ enum: ['BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED'] })
  @IsIn(['BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED'])
  difficultyLevel: ExperienceLevel;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  coverStorageKey?: string;

  @ApiPropertyOptional({ enum: ['DRAFT', 'PENDING'], default: 'PENDING' })
  @IsOptional()
  @IsIn(['DRAFT', 'PENDING'])
  initialStatus?: 'DRAFT' | 'PENDING';

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsUUID('4', { each: true })
  styleIds?: string[];

  @ApiPropertyOptional({ type: [PoseMediaInputDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => PoseMediaInputDto)
  media?: PoseMediaInputDto[];
}

export class UpdateYogaPoseDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  categoryId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  nameVi?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  sanskritName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  instructions?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  benefits?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  precautions?: string;

  @ApiPropertyOptional({ enum: ['BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED'] })
  @IsOptional()
  @IsIn(['BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED'])
  difficultyLevel?: ExperienceLevel;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  coverStorageKey?: string | null;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsUUID('4', { each: true })
  styleIds?: string[];

  @ApiPropertyOptional({ type: [PoseMediaInputDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => PoseMediaInputDto)
  media?: PoseMediaInputDto[];
}

export class AdminListPosesQueryDto {
  @ApiPropertyOptional({ enum: ['DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'ARCHIVED'] })
  @IsOptional()
  @IsIn(['DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'ARCHIVED'])
  reviewStatus?: ReviewStatus;
}

export class RejectContentDto {
  @ApiProperty({ example: 'Thiếu lưu ý an toàn cho người đau thắt lưng' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason: string;
}

export class UploadAdminImageDto {
  @ApiProperty({ enum: ['pose', 'program', 'studio', 'avatar'], default: 'pose' })
  @IsOptional()
  @IsIn(['pose', 'program', 'studio', 'avatar'])
  purpose?: 'pose' | 'program' | 'studio' | 'avatar';

  @ApiProperty({ example: 'image/jpeg' })
  @IsString()
  @IsIn(['image/jpeg', 'image/png', 'image/webp'])
  contentType: string;

  @ApiProperty({ description: 'Nội dung ảnh mã hóa Base64 (tối đa 5MB)' })
  @IsString()
  @IsNotEmpty()
  dataBase64: string;
}
