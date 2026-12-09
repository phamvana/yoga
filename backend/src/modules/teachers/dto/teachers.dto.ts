import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBooleanString,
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
} from 'class-validator';
import { ExperienceLevel } from '../../profiles/entities/user-profile.entity';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class ListTeachersQueryDto {
  @ApiPropertyOptional({ description: 'Tìm theo tên giáo viên hoặc giới thiệu' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({ description: 'Lọc theo thành phố (ví dụ: TP. Hồ Chí Minh)' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional({ description: 'Chỉ hiển thị giáo viên đã xác minh (true/false)' })
  @IsOptional()
  @IsBooleanString()
  verifiedOnly?: string;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 50 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

export class UpsertTeacherProfileDto {
  @ApiPropertyOptional({ example: 'Giáo viên Hatha & Yin Yoga với 6 năm kinh nghiệm giảng dạy.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  introduction?: string;

  @ApiPropertyOptional({ minimum: 0, maximum: 60, example: 6 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(60)
  experienceYears?: number;

  @ApiPropertyOptional({ type: [String], example: ['vi', 'en'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(15, { each: true })
  teachingLanguages?: string[];
}

export class SubmitCertificateDto {
  @ApiProperty({ example: 'RYT 200 Yoga Alliance' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  certificateName: string;

  @ApiProperty({ example: 'Yoga Alliance International' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  issuingOrganization: string;

  @ApiPropertyOptional({ example: '2022-05-15' })
  @IsOptional()
  @Matches(ISO_DATE_REGEX, { message: 'issueDate phải có định dạng YYYY-MM-DD' })
  issueDate?: string;

  @ApiPropertyOptional({ example: '2028-05-15' })
  @IsOptional()
  @Matches(ISO_DATE_REGEX, { message: 'expiryDate phải có định dạng YYYY-MM-DD' })
  expiryDate?: string;

  @ApiProperty({ description: 'storageKey ảnh chứng chỉ đã upload qua /media/presign' })
  @IsString()
  @IsNotEmpty()
  documentStorageKey: string;
}

export class SubmitPoseProposalDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiProperty({ example: 'Tư thế Chim Bồ Câu' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  nameVi: string;

  @ApiPropertyOptional({ example: 'Eka Pada Rajakapotasana' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  sanskritName?: string;

  @ApiProperty({ example: 'tu-the-chim-bo-cau-kapotasana' })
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
}
