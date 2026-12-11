import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { UserSession } from '../auth/entities/user-session.entity';
import { Comment } from '../community/entities/comment.entity';
import { Post } from '../community/entities/post.entity';
import { Report } from '../community/entities/report.entity';
import { LearningProgram } from '../learning/entities/learning-program.entity';
import { LessonPose } from '../learning/entities/lesson-pose.entity';
import { Lesson } from '../learning/entities/lesson.entity';
import { ProgramLesson } from '../learning/entities/program-lesson.entity';
import { NotificationsModule } from '../notifications/notifications.module';
import { MediaModule } from '../media/media.module';
import { Studio } from '../studios/entities/studio.entity';
import { TeacherCertificate } from '../teachers/entities/teacher-certificate.entity';
import { TeacherProfile } from '../teachers/entities/teacher-profile.entity';
import { Role } from '../users/entities/role.entity';
import { UserRole } from '../users/entities/user-role.entity';
import { User } from '../users/entities/user.entity';
import { PoseMedia } from '../yoga/entities/pose-media.entity';
import { PoseStyle } from '../yoga/entities/pose-style.entity';
import { YogaCategory } from '../yoga/entities/yoga-category.entity';
import { YogaPose } from '../yoga/entities/yoga-pose.entity';
import { YogaStyle } from '../yoga/entities/yoga-style.entity';
import { AdminLearningService } from './admin-learning.service';
import { AdminModerationController } from './admin-moderation.controller';
import { AdminModerationService } from './admin-moderation.service';
import { AdminVerificationService } from './admin-verification.service';
import { AdminYogaController } from './admin-yoga.controller';
import { AdminYogaService } from './admin-yoga.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      YogaCategory,
      YogaStyle,
      YogaPose,
      PoseMedia,
      PoseStyle,
      LearningProgram,
      Lesson,
      ProgramLesson,
      LessonPose,
      Post,
      Comment,
      Report,
      User,
      Role,
      UserRole,
      UserSession,
      TeacherProfile,
      TeacherCertificate,
      Studio,
      AuditLog,
    ]),
    NotificationsModule,
    MediaModule,
  ],
  controllers: [AdminYogaController, AdminModerationController],
  providers: [
    AdminYogaService,
    AdminLearningService,
    AdminModerationService,
    AdminVerificationService,
  ],
  exports: [
    AdminYogaService,
    AdminLearningService,
    AdminModerationService,
    AdminVerificationService,
  ],
})
export class AdminModule {}
