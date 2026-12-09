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
  CreateStudioDto,
  ListStudiosQueryDto,
  UpdateStudioDto,
} from './dto/studios.dto';
import { StudiosService } from './studios.service';

@ApiTags('Studios')
@Controller('studios')
export class StudiosController {
  constructor(private readonly studiosService: StudiosService) {}

  @Get()
  @ApiOperation({ summary: 'Tìm kiếm phòng tập Yoga đã xác minh theo tên và khu vực' })
  listVerifiedStudios(@Query() query: ListStudiosQueryDto) {
    return this.studiosService.listVerifiedStudios(query);
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.STUDIO_OWNER, RoleName.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Studio Owner] Xem danh sách phòng tập do tôi sở hữu' })
  listMyStudios(@CurrentUser() user: AuthenticatedUser) {
    return this.studiosService.listMyStudios(user.id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.STUDIO_OWNER, RoleName.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Studio Owner] Tạo hồ sơ phòng tập cơ bản (chờ Admin xác minh)' })
  createStudio(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateStudioDto,
  ) {
    return this.studiosService.createStudio(user.id, dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(RoleName.STUDIO_OWNER, RoleName.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Studio Owner] Cập nhật hồ sơ phòng tập thuộc quyền sở hữu' })
  updateStudio(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) studioId: string,
    @Body() dto: UpdateStudioDto,
  ) {
    const isAdmin = user.roles.includes(RoleName.ADMIN);
    return this.studiosService.updateStudio(user.id, isAdmin, studioId, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Xem chi tiết phòng tập Yoga đã xác minh' })
  getStudioDetail(@Param('id', ParseUUIDPipe) studioId: string) {
    return this.studiosService.getVerifiedStudioDetail(studioId);
  }
}
