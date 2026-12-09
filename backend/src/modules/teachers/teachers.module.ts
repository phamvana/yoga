import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StudioTeacher } from '../studios/entities/studio-teacher.entity';
import { YogaPose } from '../yoga/entities/yoga-pose.entity';
import { TeacherCertificate } from './entities/teacher-certificate.entity';
import { TeacherProfile } from './entities/teacher-profile.entity';
import { TeachersController } from './teachers.controller';
import { TeachersService } from './teachers.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TeacherProfile,
      TeacherCertificate,
      StudioTeacher,
      YogaPose,
    ]),
  ],
  controllers: [TeachersController],
  providers: [TeachersService],
  exports: [TeachersService, TypeOrmModule],
})
export class TeachersModule {}
