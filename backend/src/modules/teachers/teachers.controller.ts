import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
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
import {
  ListTeachersQueryDto,
  SubmitCertificateDto,
  SubmitPoseProposalDto,
  UpsertTeacherProfileDto,
} from './dto/teachers.dto';
import { TeachersService } from './teachers.service';

@ApiTags('Teachers')
@Controller('teachers')
export class TeachersController {
  constructor(private readonly teachersService: TeachersService) {}

  @Get()
  @ApiOperation({ summary: 'Tìm kiếm danh sách giáo viên Yoga (lọc theo tên, thành phố, xác minh)' })
  listTeachers(@Query() query: ListTeachersQueryDto) {
    return this.teachersService.listTeachers(query);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.TEACHER, RoleName.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Teacher] Xem hồ sơ giảng dạy, chứng chỉ và tư thế đã đề xuất của tôi' })
  getMyWorkspace(@CurrentUser() user: AuthenticatedUser) {
    return this.teachersService.getMyTeacherWorkspace(user.id);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.TEACHER, RoleName.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Teacher] Tạo/cập nhật hồ sơ chuyên môn của giáo viên' })
  upsertMyProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpsertTeacherProfileDto,
  ) {
    return this.teachersService.upsertMyProfile(user.id, dto);
  }

  @Post('me/certificates')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.TEACHER, RoleName.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Teacher] Gửi chứng chỉ giảng dạy để Admin xác minh huy hiệu' })
  submitCertificate(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SubmitCertificateDto,
  ) {
    return this.teachersService.submitCertificate(user.id, dto);
  }

  @Post('me/pose-submissions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.TEACHER, RoleName.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Teacher] Đề xuất tư thế Yoga mới (vào hàng đợi PENDING chờ duyệt)' })
  submitPoseProposal(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SubmitPoseProposalDto,
  ) {
    return this.teachersService.submitPoseProposal(user.id, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Xem chi tiết hồ sơ công khai của giáo viên Yoga' })
  getTeacherDetail(@Param('id', ParseUUIDPipe) id: string) {
    return this.teachersService.getTeacherDetail(id);
  }
}
