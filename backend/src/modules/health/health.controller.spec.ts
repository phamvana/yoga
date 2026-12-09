import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

describe('HealthController', () => {
  let controller: HealthController;
  let queryMock: jest.Mock;

  beforeEach(async () => {
    queryMock = jest.fn();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        HealthService,
        {
          provide: DataSource,
          useValue: { query: queryMock },
        },
      ],
    }).compile();

    controller = module.get<HealthController>(HealthController);
  });

  it('returns status ok when PostgreSQL responds', async () => {
    queryMock.mockResolvedValueOnce([{ '?column?': 1 }]);
    const result = await controller.getHealth();
    expect(result.status).toBe('ok');
    expect(result.database).toBe('up');
    expect(result.service).toBe('yoga-community-api');
  });

  it('returns status degraded when PostgreSQL is unavailable', async () => {
    queryMock.mockRejectedValueOnce(new Error('connection refused'));
    const result = await controller.getHealth();
    expect(result.status).toBe('degraded');
    expect(result.database).toBe('down');
  });
});
