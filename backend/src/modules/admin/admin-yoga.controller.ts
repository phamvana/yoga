import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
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
import { MediaService } from '../media/media.service';
import { AdminLearningService } from './admin-learning.service';
import { AdminYogaService } from './admin-yoga.service';
import {
  AdminListLearningQueryDto,
  CreateLessonDto,
  CreateProgramDto,
  UpdateLessonDto,
  UpdateProgramDto,
} from './dto/admin-learning.dto';
import {
  AdminListPosesQueryDto,
  CreateYogaCategoryDto,
  CreateYogaPoseDto,
  CreateYogaStyleDto,
  RejectContentDto,
  UpdateYogaCategoryDto,
  UpdateYogaPoseDto,
  UpdateYogaStyleDto,
  UploadAdminImageDto,
} from './dto/admin-yoga.dto';

@ApiTags('Admin — Yoga Content & Approval')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleName.ADMIN, RoleName.CONTENT_EDITOR)
@Controller('admin')
export class AdminYogaController {
  constructor(
    private readonly adminYogaService: AdminYogaService,
    private readonly adminLearningService: AdminLearningService,
    private readonly mediaService: MediaService,
  ) {}

  @Post('media/upload')
  @ApiOperation({ summary: '[Admin/Editor] Tải ảnh trực tiếp lên máy chủ (JPEG/PNG/WebP tối đa 5MB)' })
  uploadAdminImage(@Body() dto: UploadAdminImageDto) {
    return this.mediaService.saveLocalImageUpload(
      dto.purpose ?? 'pose',
      dto.contentType,
      dto.dataBase64,
    );
  }

  @Post('yoga/categories')
  @ApiOperation({ summary: '[Admin/Editor] Tạo danh mục tư thế Yoga' })
  createCategory(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateYogaCategoryDto,
  ) {
    return this.adminYogaService.createCategory(user.id, dto);
  }

  @Patch('yoga/categories/:id')
  @ApiOperation({ summary: '[Admin/Editor] Cập nhật danh mục tư thế Yoga' })
  updateCategory(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateYogaCategoryDto,
  ) {
    return this.adminYogaService.updateCategory(user.id, id, dto);
  }

  @Post('yoga/styles')
  @ApiOperation({ summary: '[Admin/Editor] Tạo phong cách Yoga' })
  createStyle(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateYogaStyleDto,
  ) {
    return this.adminYogaService.createStyle(user.id, dto);
  }

  @Patch('yoga/styles/:id')
  @ApiOperation({ summary: '[Admin/Editor] Cập nhật phong cách Yoga' })
  updateStyle(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateYogaStyleDto,
  ) {
    return this.adminYogaService.updateStyle(user.id, id, dto);
  }

  @Get('yoga/poses')
  @ApiOperation({ summary: '[Admin/Editor] Danh sách tư thế theo hàng đợi duyệt (mọi trạng thái)' })
  listPosesForReview(@Query() query: AdminListPosesQueryDto) {
    return this.adminYogaService.listPosesForReview(query.reviewStatus);
  }

  @Post('yoga/poses')
  @ApiOperation({ summary: '[Admin/Editor] Tạo tư thế Yoga mới (mặc định PENDING/DRAFT)' })
  createPose(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateYogaPoseDto,
  ) {
    return this.adminYogaService.createPose(user.id, dto);
  }

  @Patch('yoga/poses/:id')
  @ApiOperation({ summary: '[Admin/Editor] Cập nhật thông tin, phong cách và media của tư thế' })
  updatePose(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateYogaPoseDto,
  ) {
    return this.adminYogaService.updatePose(user.id, id, dto);
  }

  @Delete('yoga/poses/:id')
  @ApiOperation({ summary: '[Admin/Editor] Xóa tư thế Yoga' })
  deletePose(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.adminYogaService.deletePose(user.id, id);
  }

  @Get('learning/programs')
  @ApiOperation({ summary: '[Admin/Editor] Danh sách tất cả chương trình học (mọi trạng thái)' })
  listPrograms(@Query() query: AdminListLearningQueryDto) {
    return this.adminLearningService.listPrograms(query.reviewStatus);
  }

  @Post('learning/programs')
  @ApiOperation({ summary: '[Admin/Editor] Tạo chương trình học Yoga mới' })
  createProgram(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateProgramDto,
  ) {
    return this.adminLearningService.createProgram(user.id, dto);
  }

  @Patch('learning/programs/:id')
  @ApiOperation({ summary: '[Admin/Editor] Cập nhật chương trình học và danh sách bài học' })
  updateProgram(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProgramDto,
  ) {
    return this.adminLearningService.updateProgram(user.id, id, dto);
  }

  @Delete('learning/programs/:id')
  @ApiOperation({ summary: '[Admin/Editor] Xóa chương trình học' })
  deleteProgram(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.adminLearningService.deleteProgram(user.id, id);
  }

  @Get('learning/lessons')
  @ApiOperation({ summary: '[Admin/Editor] Danh sách tất cả bài học (mọi trạng thái) kèm chuỗi tư thế' })
  listLessons(@Query() query: AdminListLearningQueryDto) {
    return this.adminLearningService.listLessons(query.reviewStatus);
  }

  @Post('learning/lessons')
  @ApiOperation({ summary: '[Admin/Editor] Tạo bài học mới kèm video nhúng YouTube/Vimeo và tư thế' })
  createLesson(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateLessonDto,
  ) {
    return this.adminLearningService.createLesson(user.id, dto);
  }

  @Patch('learning/lessons/:id')
  @ApiOperation({ summary: '[Admin/Editor] Cập nhật bài học' })
  updateLesson(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateLessonDto,
  ) {
    return this.adminLearningService.updateLesson(user.id, id, dto);
  }

  @Delete('learning/lessons/:id')
  @ApiOperation({ summary: '[Admin/Editor] Xóa bài học' })
  deleteLesson(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.adminLearningService.deleteLesson(user.id, id);
  }

  @Post('content/:type/:id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '[Admin/Editor] Phê duyệt và xuất bản nội dung (pose / program / lesson)' })
  approveContent(
    @CurrentUser() user: AuthenticatedUser,
    @Param('type') type: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    if (type === 'program') {
      return this.adminLearningService.approveProgram(user.id, id);
    }
    if (type === 'lesson') {
      return this.adminLearningService.approveLesson(user.id, id);
    }
    return this.adminYogaService.approveContent(user.id, type, id);
  }

  @Post('content/:type/:id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '[Admin/Editor] Từ chối nội dung kèm lý do biên tập (pose / program / lesson)' })
  rejectContent(
    @CurrentUser() user: AuthenticatedUser,
    @Param('type') type: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectContentDto,
  ) {
    if (type === 'program') {
      return this.adminLearningService.rejectProgram(user.id, id, dto.reason);
    }
    if (type === 'lesson') {
      return this.adminLearningService.rejectLesson(user.id, id, dto.reason);
    }
    return this.adminYogaService.rejectContent(user.id, type, id, dto.reason);
  }
}
