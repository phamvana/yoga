import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MediaModule } from '../media/media.module';
import { LearningProgram } from './entities/learning-program.entity';
import { LessonPose } from './entities/lesson-pose.entity';
import { Lesson } from './entities/lesson.entity';
import { ProgramLesson } from './entities/program-lesson.entity';
import { SavedLesson, SavedProgram } from './entities/saved-learning.entity';
import { UserLessonProgress } from './entities/user-lesson-progress.entity';
import { UserProgramEnrollment } from './entities/user-program-enrollment.entity';
import { LearningController } from './learning.controller';
import { LearningService } from './learning.service';
import { UserLearningController } from './user-learning.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      LearningProgram,
      Lesson,
      ProgramLesson,
      LessonPose,
      UserProgramEnrollment,
      UserLessonProgress,
      SavedProgram,
      SavedLesson,
    ]),
    MediaModule,
  ],
  controllers: [LearningController, UserLearningController],
  providers: [LearningService],
  exports: [LearningService, TypeOrmModule],
})
export class LearningModule {}
