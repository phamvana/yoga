import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { ExperienceLevel } from '../../profiles/entities/user-profile.entity';
import { DevicePlatform } from '../entities/user-device.entity';

export class PrivacySettingsDto {
  @ApiPropertyOptional({ enum: ['PUBLIC', 'FOLLOWERS', 'PRIVATE'] })
  @IsOptional()
  @IsIn(['PUBLIC', 'FOLLOWERS', 'PRIVATE'])
  profileVisibility?: 'PUBLIC' | 'FOLLOWERS' | 'PRIVATE';

  @ApiPropertyOptional({ enum: ['PRIVATE', 'FOLLOWERS', 'PUBLIC'] })
  @IsOptional()
  @IsIn(['PRIVATE', 'FOLLOWERS', 'PUBLIC'])
  practiceLogVisibility?: 'PRIVATE' | 'FOLLOWERS' | 'PUBLIC';
}

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Minh Anh' })
  @IsOptional()
  @IsString()
  @Length(2, 100)
  displayName?: string;

  @ApiPropertyOptional({ example: 'minhanh_yoga' })
  @IsOptional()
  @IsString()
  @Length(3, 50)
  @Matches(/^[a-zA-Z0-9._-]+$/, {
    message: 'Username chỉ được chứa chữ cái, chữ số, dấu chấm, gạch dưới hoặc gạch ngang',
  })
  username?: string;

  @ApiPropertyOptional({ example: 'https://cdn.example.com/avatars/user.webp' })
  @IsOptional()
  @IsUrl({ protocols: ['https', 'http'], require_protocol: true })
  avatarUrl?: string;

  @ApiPropertyOptional({ example: 'Yêu thích Hatha Yoga buổi sáng' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @ApiPropertyOptional({ example: 'TP. Hồ Chí Minh' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional({ example: 'VN' })
  @IsOptional()
  @IsString()
  @Length(2, 2)
  @Matches(/^[A-Z]{2}$/, { message: 'Mã quốc gia phải theo chuẩn ISO 3166-1 alpha-2 (ví dụ: VN)' })
  countryCode?: string;

  @ApiPropertyOptional({ enum: ['BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED'] })
  @IsOptional()
  @IsIn(['BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED'])
  experienceLevel?: ExperienceLevel;

  @ApiPropertyOptional({ type: [String], example: ['flexibility', 'stress_relief'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  goals?: string[];

  @ApiPropertyOptional({ type: [String], example: ['hatha-yoga', 'yin-yoga'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  preferredStyles?: string[];

  @ApiPropertyOptional({ type: PrivacySettingsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => PrivacySettingsDto)
  privacySettings?: PrivacySettingsDto;

  @ApiPropertyOptional({ example: 'Asia/Ho_Chi_Minh' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  timezone?: string;
}

export class RegisterDeviceDto {
  @ApiProperty({ enum: ['ANDROID', 'IOS', 'WEB'] })
  @IsIn(['ANDROID', 'IOS', 'WEB'])
  platform: DevicePlatform;

  @ApiProperty({ description: 'FCM push token của thiết bị' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  pushToken: string;

  @ApiPropertyOptional({ example: 'Samsung Galaxy S24' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  deviceName?: string;
}

export class DeleteAccountDto {
  @ApiPropertyOptional({ description: 'Lý do xóa tài khoản (không bắt buộc)' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
