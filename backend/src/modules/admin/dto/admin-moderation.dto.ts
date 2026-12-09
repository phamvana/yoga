import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { RoleName } from '../../../common/enums/role.enum';
import { ReportStatus } from '../../community/entities/report.entity';

export type ModerationAction =
  | 'NONE'
  | 'HIDE_POST'
  | 'HIDE_COMMENT'
  | 'SUSPEND_USER';

export class AdminListReportsQueryDto {
  @ApiPropertyOptional({ enum: ['PENDING', 'REVIEWING', 'RESOLVED', 'DISMISSED'] })
  @IsOptional()
  @IsIn(['PENDING', 'REVIEWING', 'RESOLVED', 'DISMISSED'])
  status?: ReportStatus;
}

export class ReviewReportDto {
  @ApiProperty({ enum: ['REVIEWING', 'RESOLVED', 'DISMISSED'] })
  @IsIn(['REVIEWING', 'RESOLVED', 'DISMISSED'])
  status: Exclude<ReportStatus, 'PENDING'>;

  @ApiPropertyOptional({
    enum: ['NONE', 'HIDE_POST', 'HIDE_COMMENT', 'SUSPEND_USER'],
    default: 'NONE',
  })
  @IsOptional()
  @IsIn(['NONE', 'HIDE_POST', 'HIDE_COMMENT', 'SUSPEND_USER'])
  action?: ModerationAction;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class UpdateUserStatusDto {
  @ApiProperty({ enum: ['ACTIVE', 'SUSPENDED'] })
  @IsIn(['ACTIVE', 'SUSPENDED'])
  status: 'ACTIVE' | 'SUSPENDED';

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class SetUserRolesDto {
  @ApiProperty({ enum: RoleName, isArray: true, example: ['USER', 'TEACHER'] })
  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(RoleName, { each: true })
  roles: RoleName[];
}
