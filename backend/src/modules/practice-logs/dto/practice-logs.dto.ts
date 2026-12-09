import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PracticeLogVisibility } from '../entities/practice-log.entity';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export class CreatePracticeLogDto {
  @ApiProperty({ example: '2026-12-09', description: 'Ngày tập (YYYY-MM-DD)' })
  @Matches(ISO_DATE_REGEX, { message: 'practiceDate phải có định dạng YYYY-MM-DD' })
  practiceDate: string;

  @ApiPropertyOptional({ example: '2026-12-09T06:30:00Z' })
  @IsOptional()
  @IsDateString()
  startedAt?: string;

  @ApiProperty({ example: 30, minimum: 1, maximum: 600 })
  @IsInt()
  @Min(1)
  @Max(600)
  durationMinutes: number;

  @ApiPropertyOptional({ description: 'UUID phong cách Yoga' })
  @IsOptional()
  @IsUUID()
  styleId?: string;

  @ApiPropertyOptional({ description: 'UUID chương trình học liên quan' })
  @IsOptional()
  @IsUUID()
  programId?: string;

  @ApiPropertyOptional({ example: 'Cảm thấy vai gáy nhẹ hơn sau chuỗi Mèo - Bò' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @ApiPropertyOptional({
    enum: ['PRIVATE', 'FOLLOWERS', 'PUBLIC'],
    default: 'PRIVATE',
    description: 'Mặc định luôn là PRIVATE theo quy tắc quyền riêng tư',
  })
  @IsOptional()
  @IsIn(['PRIVATE', 'FOLLOWERS', 'PUBLIC'])
  visibility?: PracticeLogVisibility;
}

export class UpdatePracticeLogDto {
  @ApiPropertyOptional({ example: '2026-12-09' })
  @IsOptional()
  @Matches(ISO_DATE_REGEX, { message: 'practiceDate phải có định dạng YYYY-MM-DD' })
  practiceDate?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 600 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(600)
  durationMinutes?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  styleId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  programId?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string | null;

  @ApiPropertyOptional({ enum: ['PRIVATE', 'FOLLOWERS', 'PUBLIC'] })
  @IsOptional()
  @IsIn(['PRIVATE', 'FOLLOWERS', 'PUBLIC'])
  visibility?: PracticeLogVisibility;
}

export class ListPracticeLogsQueryDto {
  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @Matches(ISO_DATE_REGEX, { message: 'from phải có định dạng YYYY-MM-DD' })
  from?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @Matches(ISO_DATE_REGEX, { message: 'to phải có định dạng YYYY-MM-DD' })
  to?: string;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class PracticeLogSummaryQueryDto {
  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @Matches(ISO_DATE_REGEX, { message: 'from phải có định dạng YYYY-MM-DD' })
  from?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @Matches(ISO_DATE_REGEX, { message: 'to phải có định dạng YYYY-MM-DD' })
  to?: string;
}
