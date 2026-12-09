import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MediaModule } from '../media/media.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { User } from '../users/entities/user.entity';
import { CommunityController } from './community.controller';
import { CommunityService } from './community.service';
import { Comment } from './entities/comment.entity';
import { PostMedia } from './entities/post-media.entity';
import { Post } from './entities/post.entity';
import { Report } from './entities/report.entity';
import { Block, PostLike, UserFollow } from './entities/social-relations.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Post,
      PostMedia,
      Comment,
      PostLike,
      UserFollow,
      Block,
      Report,
      User,
    ]),
    MediaModule,
    NotificationsModule,
  ],
  controllers: [CommunityController],
  providers: [CommunityService],
  exports: [CommunityService, TypeOrmModule],
})
export class CommunityModule {}
