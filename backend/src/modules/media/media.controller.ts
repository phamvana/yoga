import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ConfirmMediaUploadDto, PresignImageUploadDto } from './dto/media.dto';
import { MediaService } from './media.service';

@ApiTags('Media Upload (Images MVP)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('presign')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({ summary: 'Cấp presigned URL upload ảnh lên Object Storage (tối đa 5MB)' })
  presign(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PresignImageUploadDto,
  ) {
    return this.mediaService.createImagePresignedUpload(user.id, dto);
  }

  @Post('confirm')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Xác nhận ảnh đã upload thành công và nhận public URL' })
  confirm(@Body() dto: ConfirmMediaUploadDto) {
    return this.mediaService.confirmUpload(dto.storageKey);
  }
}
