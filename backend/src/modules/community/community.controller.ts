import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CommunityService } from './community.service';
import {
  CreateCommentDto,
  CreatePostDto,
  CreateReportDto,
  FeedQueryDto,
  ListCommentsQueryDto,
} from './dto/community.dto';

@ApiTags('Community')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class CommunityController {
  constructor(private readonly communityService: CommunityService) {}

  @Get('feed')
  @ApiOperation({ summary: 'Bảng tin cộng đồng Yoga (phân trang cursor, lọc chặn & quyền riêng tư)' })
  getFeed(@CurrentUser() user: AuthenticatedUser, @Query() query: FeedQueryDto) {
    return this.communityService.getFeed(user.id, query);
  }

  @Post('posts')
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @ApiOperation({ summary: 'Đăng bài viết cộng đồng (văn bản + tối đa 5 ảnh)' })
  createPost(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreatePostDto) {
    return this.communityService.createPost(user.id, dto);
  }

  @Get('posts/:id')
  @ApiOperation({ summary: 'Xem chi tiết bài viết cộng đồng' })
  getPostDetail(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.communityService.getPostDetail(user.id, id);
  }

  @Delete('posts/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Xóa bài viết của chính mình' })
  deleteMyPost(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.communityService.deleteMyPost(user.id, id);
  }

  @Post('posts/:id/likes')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Thích bài viết' })
  likePost(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.communityService.likePost(user.id, user.displayName, id);
  }

  @Delete('posts/:id/likes')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bỏ thích bài viết' })
  unlikePost(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.communityService.unlikePost(user.id, id);
  }

  @Get('posts/:id/comments')
  @ApiOperation({ summary: 'Danh sách bình luận của bài viết' })
  listComments(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ListCommentsQueryDto,
  ) {
    return this.communityService.listComments(user.id, id, query);
  }

  @Post('posts/:id/comments')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({ summary: 'Viết bình luận cho bài viết' })
  createComment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateCommentDto,
  ) {
    return this.communityService.createComment(user.id, user.displayName, id, dto);
  }

  @Post('users/:id/follow')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Theo dõi một người dùng' })
  followUser(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) targetUserId: string,
  ) {
    return this.communityService.followUser(user.id, user.displayName, targetUserId);
  }

  @Delete('users/:id/follow')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bỏ theo dõi một người dùng' })
  unfollowUser(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) targetUserId: string,
  ) {
    return this.communityService.unfollowUser(user.id, targetUserId);
  }

  @Post('users/:id/block')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Chặn một tài khoản (tự động hủy theo dõi hai chiều)' })
  blockUser(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) targetUserId: string,
  ) {
    return this.communityService.blockUser(user.id, targetUserId);
  }

  @Delete('users/:id/block')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bỏ chặn một tài khoản' })
  unblockUser(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) targetUserId: string,
  ) {
    return this.communityService.unblockUser(user.id, targetUserId);
  }

  @Post('reports')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Gửi báo cáo nội dung hoặc tài khoản vi phạm' })
  createReport(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateReportDto,
  ) {
    return this.communityService.createReport(user.id, dto);
  }
}
