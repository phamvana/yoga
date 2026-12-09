import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class GoogleLoginDto {
  @ApiProperty({ description: 'Google ID Token nhận từ Google Sign-In SDK' })
  @IsString()
  @IsNotEmpty()
  idToken: string;

  @ApiPropertyOptional({ description: 'Tên thiết bị (ví dụ: Pixel 7)' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  deviceName?: string;
}

export class FacebookLoginDto {
  @ApiProperty({ description: 'Facebook Access Token nhận từ Facebook SDK' })
  @IsString()
  @IsNotEmpty()
  accessToken: string;

  @ApiPropertyOptional({ description: 'Tên thiết bị' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  deviceName?: string;
}

export class RefreshTokenDto {
  @ApiProperty({ description: 'Refresh token hiện tại để xoay vòng phiên' })
  @IsString()
  @IsNotEmpty()
  refreshToken: string;

  @ApiPropertyOptional({ description: 'Tên thiết bị' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  deviceName?: string;
}

export class LogoutDto {
  @ApiPropertyOptional({ description: 'Refresh token cần thu hồi (tùy chọn)' })
  @IsOptional()
  @IsString()
  refreshToken?: string;
}

export class DevLoginDto {
  @ApiPropertyOptional({ example: 'Anh Á (Test Android)' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  displayName?: string;

  @ApiPropertyOptional({ example: 'Android Device' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  deviceName?: string;
}
