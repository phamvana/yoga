import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StudioTeacher } from './entities/studio-teacher.entity';
import { Studio } from './entities/studio.entity';
import { StudiosController } from './studios.controller';
import { StudiosService } from './studios.service';

@Module({
  imports: [TypeOrmModule.forFeature([Studio, StudioTeacher])],
  controllers: [StudiosController],
  providers: [StudiosService],
  exports: [StudiosService, TypeOrmModule],
})
export class StudiosModule {}
