import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { HealthService, HealthStatus } from './health.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Kiểm tra trạng thái hoạt động của API và PostgreSQL' })
  @ApiOkResponse({ description: 'Trả về trạng thái liveness và kết nối database' })
  async getHealth(): Promise<HealthStatus> {
    return this.healthService.check();
  }
}
