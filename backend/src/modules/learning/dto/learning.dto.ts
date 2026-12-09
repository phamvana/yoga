import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { ExperienceLevel } from '../../profiles/entities/user-profile.entity';
import { LessonProgressStatus } from '../entities/user-lesson-progress.entity';

export class ListProgramsQueryDto {
  @ApiPropertyOptional({ description: 'Tìm theo tiêu đề hoặc mô tả chương trình' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({ enum: ['BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED'] })
  @IsOptional()
  @IsIn(['BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED'])
  difficulty?: ExperienceLevel;

  @ApiPropertyOptional({ example: 'stress_relief' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  goalType?: string;

  @ApiPropertyOptional({ description: 'Cursor phân trang' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  cursor?: string;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 50 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

export class UpdateLessonProgressDto {
  @ApiProperty({ enum: ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'] })
  @IsIn(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'])
  status: LessonProgressStatus;

  @ApiPropertyOptional({ minimum: 0, maximum: 100, example: 45 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  progressPercent?: number;

  @ApiPropertyOptional({ minimum: 0, example: 320 })
  @IsOptional()
  @IsInt()
  @Min(0)
  lastPositionSeconds?: number;
}
