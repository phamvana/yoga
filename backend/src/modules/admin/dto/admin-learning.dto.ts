import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { ExperienceLevel } from '../../profiles/entities/user-profile.entity';
import { ExternalVideoProvider } from '../../yoga/entities/pose-media.entity';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class ProgramLessonLinkDto {
  @ApiProperty()
  @IsUUID()
  lessonId: string;

  @ApiProperty({ minimum: 1 })
  @IsInt()
  @Min(1)
  sequenceNo: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;
}

export class LessonPoseLinkDto {
  @ApiProperty()
  @IsUUID()
  poseId: string;

  @ApiProperty({ minimum: 1 })
  @IsInt()
  @Min(1)
  sequenceNo: number;

  @ApiPropertyOptional({ minimum: 5, maximum: 600 })
  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(600)
  holdSeconds?: number;
}

export class CreateProgramDto {
  @ApiProperty({ example: '7 ngày làm quen Yoga cho người mới' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @ApiProperty({ example: '7-ngay-lam-quen-yoga' })
  @IsString()
  @Matches(SLUG_REGEX, { message: 'Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang' })
  @MaxLength(220)
  slug: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  summary: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ enum: ['BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED'] })
  @IsIn(['BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED'])
  difficultyLevel: ExperienceLevel;

  @ApiProperty({ example: 'flexibility' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  goalType: string;

  @ApiProperty({ minimum: 1, maximum: 365, example: 7 })
  @IsInt()
  @Min(1)
  @Max(365)
  estimatedDays: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  coverStorageKey?: string;

  @ApiPropertyOptional({ enum: ['DRAFT', 'PENDING'], default: 'PENDING' })
  @IsOptional()
  @IsIn(['DRAFT', 'PENDING'])
  initialStatus?: 'DRAFT' | 'PENDING';

  @ApiPropertyOptional({ type: [ProgramLessonLinkDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => ProgramLessonLinkDto)
  lessons?: ProgramLessonLinkDto[];
}

export class UpdateProgramDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  summary?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ enum: ['BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED'] })
  @IsOptional()
  @IsIn(['BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED'])
  difficultyLevel?: ExperienceLevel;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(40)
  goalType?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 365 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(365)
  estimatedDays?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  coverStorageKey?: string | null;

  @ApiPropertyOptional({ type: [ProgramLessonLinkDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => ProgramLessonLinkDto)
  lessons?: ProgramLessonLinkDto[];
}

export class CreateLessonDto {
  @ApiProperty({ example: 'Ngày 1: Hít thở đúng & đánh thức cột sống' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  summary?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiPropertyOptional({ enum: ['YOUTUBE', 'VIMEO'] })
  @IsOptional()
  @IsIn(['YOUTUBE', 'VIMEO'])
  videoProvider?: ExternalVideoProvider;

  @ApiPropertyOptional({ example: 'https://www.youtube.com/watch?v=v7AYKMP6rOE' })
  @IsOptional()
  @IsString()
  videoUrl?: string;

  @ApiProperty({ minimum: 1, maximum: 180, example: 15 })
  @IsInt()
  @Min(1)
  @Max(180)
  durationMinutes: number;

  @ApiProperty({ enum: ['BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED'] })
  @IsIn(['BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED'])
  difficultyLevel: ExperienceLevel;

  @ApiPropertyOptional({ enum: ['DRAFT', 'PENDING'], default: 'PENDING' })
  @IsOptional()
  @IsIn(['DRAFT', 'PENDING'])
  initialStatus?: 'DRAFT' | 'PENDING';

  @ApiPropertyOptional({ description: 'Gắn nhanh bài học mới vào một chương trình học' })
  @IsOptional()
  @IsUUID()
  programId?: string;

  @ApiPropertyOptional({ minimum: 1, description: 'Thứ tự bài học trong chương trình' })
  @IsOptional()
  @IsInt()
  @Min(1)
  sequenceNo?: number;

  @ApiPropertyOptional({ type: [LessonPoseLinkDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => LessonPoseLinkDto)
  poses?: LessonPoseLinkDto[];
}

export class UpdateLessonDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  summary?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  content?: string;

  @ApiPropertyOptional({ enum: ['YOUTUBE', 'VIMEO'] })
  @IsOptional()
  @IsIn(['YOUTUBE', 'VIMEO'])
  videoProvider?: ExternalVideoProvider | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  videoUrl?: string | null;

  @ApiPropertyOptional({ minimum: 1, maximum: 180 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(180)
  durationMinutes?: number;

  @ApiPropertyOptional({ enum: ['BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED'] })
  @IsOptional()
  @IsIn(['BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED'])
  difficultyLevel?: ExperienceLevel;

  @ApiPropertyOptional({ description: 'Gắn nhanh bài học vào một chương trình học (hoặc null để gỡ)' })
  @IsOptional()
  @IsUUID()
  programId?: string | null;

  @ApiPropertyOptional({ type: [LessonPoseLinkDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => LessonPoseLinkDto)
  poses?: LessonPoseLinkDto[];
}

export class AdminListLearningQueryDto {
  @ApiPropertyOptional({ enum: ['DRAFT', 'PENDING', 'APPROVED', 'REJECTED'] })
  @IsOptional()
  @IsIn(['DRAFT', 'PENDING', 'APPROVED', 'REJECTED'])
  reviewStatus?: 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED';
}
