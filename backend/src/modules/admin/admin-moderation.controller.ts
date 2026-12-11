import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RoleName } from '../../common/enums/role.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AdminModerationService } from './admin-moderation.service';
import { AdminVerificationService } from './admin-verification.service';
import {
  AdminListReportsQueryDto,
  ReviewReportDto,
  SetUserRolesDto,
  UpdateUserStatusDto,
} from './dto/admin-moderation.dto';
import {
  ReviewStudioStatusDto,
  ReviewTeacherCertificateDto,
} from './dto/admin-verification.dto';

@ApiTags('Admin & Moderator — Reports & Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admin')
export class AdminModerationController {
  constructor(
    private readonly moderationService: AdminModerationService,
    private readonly verificationService: AdminVerificationService,
  ) {}

  @Get('reports')
  @Roles(RoleName.ADMIN, RoleName.MODERATOR)
  @ApiOperation({ summary: '[Moderator/Admin] Danh sách báo cáo vi phạm cộng đồng' })
  listReports(@Query() query: AdminListReportsQueryDto) {
    return this.moderationService.listReports(query.status);
  }

  @Patch('reports/:id')
  @Roles(RoleName.ADMIN, RoleName.MODERATOR)
  @ApiOperation({ summary: '[Moderator/Admin] Xử lý báo cáo vi phạm kèm hành động kiểm duyệt' })
  reviewReport(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewReportDto,
  ) {
    return this.moderationService.reviewReport(user.id, id, dto);
  }

  @Patch('users/:id/status')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: '[Admin] Tạm khóa hoặc kích hoạt lại tài khoản người dùng' })
  updateUserStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserStatusDto,
  ) {
    return this.moderationService.updateUserStatus(user.id, id, dto);
  }

  @Put('users/:id/roles')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: '[Admin] Cấp hoặc cập nhật vai trò (RBAC) cho tài khoản' })
  setUserRoles(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetUserRolesDto,
  ) {
    return this.moderationService.setUserRoles(user.id, id, dto.roles);
  }

  @Get('teachers')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: '[Admin] Danh sách hồ sơ giáo viên & chứng chỉ chờ xác minh' })
  listTeachersForReview() {
    return this.verificationService.listTeachersForReview();
  }

  @Patch('teachers/:id/certificates/:certId')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: '[Admin] Xác minh hoặc từ chối chứng chỉ giáo viên (cấp huy hiệu VERIFIED)' })
  reviewTeacherCertificate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) teacherProfileId: string,
    @Param('certId', ParseUUIDPipe) certId: string,
    @Body() dto: ReviewTeacherCertificateDto,
  ) {
    return this.verificationService.reviewTeacherCertificate(
      user.id,
      teacherProfileId,
      certId,
      dto,
    );
  }

  @Get('studios')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: '[Admin] Danh sách toàn bộ hồ sơ phòng tập (mọi trạng thái)' })
  listStudiosForReview(@Query('status') status?: string) {
    return this.verificationService.listStudiosForReview(status);
  }

  @Patch('studios/:id/status')
  @Roles(RoleName.ADMIN)
  @ApiOperation({ summary: '[Admin] Duyệt, từ chối hoặc tạm ngưng hồ sơ phòng tập' })
  reviewStudioStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) studioId: string,
    @Body() dto: ReviewStudioStatusDto,
  ) {
    return this.verificationService.reviewStudioStatus(user.id, studioId, dto);
  }
}
