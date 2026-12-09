import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { ExperienceLevel } from '../../profiles/entities/user-profile.entity';

export class ListPosesQueryDto {
  @ApiPropertyOptional({ description: 'Từ khóa tìm kiếm theo tên Việt, Sanskrit hoặc mô tả' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({ enum: ['BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED'] })
  @IsOptional()
  @IsIn(['BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED'])
  difficulty?: ExperienceLevel;

  @ApiPropertyOptional({ description: 'UUID hoặc slug của danh mục' })
  @IsOptional()
  @IsString()
  @MaxLength(180)
  category?: string;

  @ApiPropertyOptional({ description: 'UUID hoặc slug của phong cách Yoga' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  style?: string;

  @ApiPropertyOptional({ description: 'Con trỏ phân trang (cursor)' })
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
