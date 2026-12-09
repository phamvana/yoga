import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PostVisibility } from '../entities/post.entity';
import { ReportTargetType } from '../entities/report.entity';

export class FeedQueryDto {
  @ApiPropertyOptional({ enum: ['all', 'following'], default: 'all' })
  @IsOptional()
  @IsIn(['all', 'following'])
  scope?: 'all' | 'following';

  @ApiPropertyOptional({ description: 'Cursor phân trang (base64url)' })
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

export class CreatePostDto {
  @ApiProperty({ example: 'Hoàn thành buổi Hatha sáng nay 20 phút, cảm thấy cơ thể nhẹ nhàng hẳn!' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(3000)
  content: string;

  @ApiPropertyOptional({
    enum: ['PUBLIC', 'FOLLOWERS', 'PRIVATE'],
    default: 'PUBLIC',
  })
  @IsOptional()
  @IsIn(['PUBLIC', 'FOLLOWERS', 'PRIVATE'])
  visibility?: PostVisibility;

  @ApiPropertyOptional({
    type: [String],
    description: 'Danh sách storageKey ảnh đã upload qua /media/presign (tối đa 5 ảnh)',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(5)
  @IsString({ each: true })
  imageKeys?: string[];
}

export class ListCommentsQueryDto {
  @ApiPropertyOptional({ default: 30, minimum: 1, maximum: 100 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class CreateCommentDto {
  @ApiProperty({ example: 'Tuyệt vời quá, chúc bạn duy trì thói quen mỗi sáng nhé!' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1500)
  content: string;

  @ApiPropertyOptional({ description: 'UUID bình luận cha nếu trả lời bình luận' })
  @IsOptional()
  @IsUUID()
  parentCommentId?: string;
}

export class CreateReportDto {
  @ApiProperty({ enum: ['USER', 'POST', 'COMMENT', 'POSE', 'LESSON', 'STUDIO'] })
  @IsIn(['USER', 'POST', 'COMMENT', 'POSE', 'LESSON', 'STUDIO'])
  targetType: ReportTargetType;

  @ApiProperty({ description: 'UUID đối tượng bị báo cáo' })
  @IsUUID()
  targetId: string;

  @ApiProperty({ example: 'SPAM', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  reason: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}
