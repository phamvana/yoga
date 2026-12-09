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
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import {
  DeleteAccountDto,
  RegisterDeviceDto,
  UpdateProfileDto,
} from './dto/users.dto';
import { UsersService } from './users.service';

@ApiTags('Users & Profiles')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me/profile')
  @ApiOperation({ summary: 'Xem đầy đủ hồ sơ cá nhân của tôi' })
  getMyProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.getMyProfile(user.id);
  }

  @Patch('me/profile')
  @ApiOperation({ summary: 'Cập nhật hồ sơ, trình độ, mục tiêu và quyền riêng tư' })
  updateMyProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.usersService.updateMyProfile(user.id, dto);
  }

  @Post('me/devices')
  @ApiOperation({ summary: 'Đăng ký hoặc cập nhật push token (FCM) cho thiết bị' })
  registerDevice(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RegisterDeviceDto,
  ) {
    return this.usersService.registerDevice(user.id, dto);
  }

  @Delete('me/devices/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Gỡ một thiết bị đã đăng ký push token' })
  async removeDevice(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) deviceId: string,
  ) {
    await this.usersService.removeDevice(user.id, deviceId);
    return { removed: true };
  }

  @Delete('me')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Yêu cầu xóa tài khoản và thu hồi toàn bộ phiên đăng nhập' })
  async deleteAccount(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: DeleteAccountDto,
  ) {
    await this.usersService.requestAccountDeletion(user.id, dto?.reason);
    return { deletionRequested: true };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Xem hồ sơ công khai của người dùng khác' })
  getPublicProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) targetUserId: string,
  ) {
    return this.usersService.getPublicProfile(targetUserId, user.id);
  }
}
