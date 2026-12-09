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
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import {
  CreatePracticeLogDto,
  ListPracticeLogsQueryDto,
  PracticeLogSummaryQueryDto,
  UpdatePracticeLogDto,
} from './dto/practice-logs.dto';
import { PracticeLogsService } from './practice-logs.service';

@ApiTags('Practice Logs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('practice-logs')
export class PracticeLogsController {
  constructor(private readonly practiceLogsService: PracticeLogsService) {}

  @Post()
  @ApiOperation({ summary: 'Ghi nhận một buổi luyện tập mới (mặc định PRIVATE)' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePracticeLogDto,
  ) {
    return this.practiceLogsService.create(user.id, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Danh sách nhật ký luyện tập cá nhân theo khoảng ngày' })
  listMyLogs(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListPracticeLogsQueryDto,
  ) {
    return this.practiceLogsService.listMyLogs(user.id, query);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Thống kê tổng số buổi và tổng thời lượng luyện tập của tôi' })
  getMySummary(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PracticeLogSummaryQueryDto,
  ) {
    return this.practiceLogsService.getMySummary(user.id, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Xem chi tiết một bản ghi nhật ký của tôi' })
  getMyLogDetail(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.practiceLogsService.getMyLogDetail(user.id, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Cập nhật nhật ký luyện tập của tôi' })
  updateMyLog(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePracticeLogDto,
  ) {
    return this.practiceLogsService.updateMyLog(user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Xóa một bản ghi nhật ký của tôi' })
  deleteMyLog(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.practiceLogsService.deleteMyLog(user.id, id);
  }
}
