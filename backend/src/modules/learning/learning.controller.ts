import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ListProgramsQueryDto, UpdateLessonProgressDto } from './dto/learning.dto';
import { LearningService } from './learning.service';

@ApiTags('Learning Programs & Lessons')
@Controller('learning')
export class LearningController {
  constructor(private readonly learningService: LearningService) {}

  @Get('programs')
  @ApiOperation({ summary: 'Danh sách chương trình học Yoga đã duyệt (phân trang cursor)' })
  listPrograms(@Query() query: ListProgramsQueryDto) {
    return this.learningService.listApprovedPrograms(query);
  }

  @Get('programs/:id')
  @ApiOperation({ summary: 'Chi tiết chương trình học (theo UUID hoặc slug) và danh sách bài học' })
  getProgramDetail(@Param('id') idOrSlug: string) {
    return this.learningService.getApprovedProgramDetail(idOrSlug);
  }

  @Post('programs/:id/enroll')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Tham gia một chương trình học Yoga' })
  enrollProgram(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) programId: string,
  ) {
    return this.learningService.enrollProgram(user.id, programId);
  }

  @Get('lessons/:id')
  @ApiOperation({ summary: 'Chi tiết bài học đã duyệt (gồm video nhúng và danh sách tư thế)' })
  getLessonDetail(@Param('id', ParseUUIDPipe) lessonId: string) {
    return this.learningService.getApprovedLessonDetail(lessonId);
  }

  @Put('lessons/:id/progress')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Lưu tiến độ hoặc đánh dấu hoàn thành bài học (yêu cầu đã tham gia chương trình)',
  })
  updateLessonProgress(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) lessonId: string,
    @Body() dto: UpdateLessonProgressDto,
  ) {
    return this.learningService.updateLessonProgress(user.id, lessonId, dto);
  }
}
