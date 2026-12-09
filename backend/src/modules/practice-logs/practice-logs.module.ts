import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PracticeLog } from './entities/practice-log.entity';
import { PracticeLogsController } from './practice-logs.controller';
import { PracticeLogsService } from './practice-logs.service';

@Module({
  imports: [TypeOrmModule.forFeature([PracticeLog])],
  controllers: [PracticeLogsController],
  providers: [PracticeLogsService],
  exports: [PracticeLogsService],
})
export class PracticeLogsModule {}
