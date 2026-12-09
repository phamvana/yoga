import {
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { LearningService } from './learning.service';

@ApiTags('My Learning & Saved Content')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users/me')
export class UserLearningController {
  constructor(private readonly learningService: LearningService) {}

  @Get('enrollments')
  @ApiOperation({ summary: 'Danh sách chương trình tôi đã tham gia kèm phần trăm hoàn thành' })
  getMyEnrollments(@CurrentUser() user: AuthenticatedUser) {
    return this.learningService.getMyEnrollments(user.id);
  }

  @Get('learning-progress')
  @ApiOperation({ summary: 'Tiến độ học tập của tôi và gợi ý bài học gần nhất để tiếp tục' })
  getMyLearningProgress(@CurrentUser() user: AuthenticatedUser) {
    return this.learningService.getMyLearningProgress(user.id);
  }

  @Put('saved-programs/:id')
  @ApiOperation({ summary: 'Lưu chương trình học vào yêu thích' })
  saveProgram(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) programId: string,
  ) {
    return this.learningService.saveProgram(user.id, programId);
  }

  @Delete('saved-programs/:id')
  @ApiOperation({ summary: 'Bỏ lưu chương trình học' })
  unsaveProgram(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) programId: string,
  ) {
    return this.learningService.unsaveProgram(user.id, programId);
  }

  @Put('saved-lessons/:id')
  @ApiOperation({ summary: 'Lưu bài học vào yêu thích' })
  saveLesson(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) lessonId: string,
  ) {
    return this.learningService.saveLesson(user.id, lessonId);
  }

  @Delete('saved-lessons/:id')
  @ApiOperation({ summary: 'Bỏ lưu bài học' })
  unsaveLesson(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) lessonId: string,
  ) {
    return this.learningService.unsaveLesson(user.id, lessonId);
  }
}
