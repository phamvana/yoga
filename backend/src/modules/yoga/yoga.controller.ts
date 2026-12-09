import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ListPosesQueryDto } from './dto/yoga.dto';
import { YogaService } from './yoga.service';

@ApiTags('Yoga Library')
@Controller('yoga')
export class YogaController {
  constructor(private readonly yogaService: YogaService) {}

  @Get('categories')
  @ApiOperation({ summary: 'Danh sách danh mục tư thế Yoga đang hoạt động' })
  listCategories() {
    return this.yogaService.listCategories();
  }

  @Get('styles')
  @ApiOperation({ summary: 'Danh sách phong cách Yoga đang hoạt động' })
  listStyles() {
    return this.yogaService.listStyles();
  }

  @Get('poses')
  @ApiOperation({
    summary: 'Tìm kiếm & lọc danh sách tư thế Yoga đã được duyệt (phân trang cursor)',
  })
  listPoses(@Query() query: ListPosesQueryDto) {
    return this.yogaService.listApprovedPoses(query);
  }

  @Get('poses/:id')
  @ApiOperation({
    summary: 'Xem chi tiết tư thế Yoga đã duyệt theo UUID hoặc slug (gồm hướng dẫn & lưu ý an toàn)',
  })
  getPoseDetail(@Param('id') idOrSlug: string) {
    return this.yogaService.getApprovedPoseDetail(idOrSlug);
  }
}
