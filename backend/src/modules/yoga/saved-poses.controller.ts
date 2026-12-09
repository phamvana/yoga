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
import { YogaService } from './yoga.service';

@ApiTags('Saved Yoga Content')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users/me/saved-poses')
export class SavedPosesController {
  constructor(private readonly yogaService: YogaService) {}

  @Get()
  @ApiOperation({ summary: 'Danh sách tư thế Yoga yêu thích đã lưu của tôi' })
  listSaved(@CurrentUser() user: AuthenticatedUser) {
    return this.yogaService.listSavedPoses(user.id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Lưu tư thế Yoga đã duyệt vào mục yêu thích' })
  savePose(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) poseId: string,
  ) {
    return this.yogaService.savePose(user.id, poseId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Bỏ lưu tư thế Yoga khỏi mục yêu thích' })
  unsavePose(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) poseId: string,
  ) {
    return this.yogaService.unsavePose(user.id, poseId);
  }
}
