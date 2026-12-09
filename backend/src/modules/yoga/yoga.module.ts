import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MediaModule } from '../media/media.module';
import { PoseMedia } from './entities/pose-media.entity';
import { PoseStyle } from './entities/pose-style.entity';
import { SavedPose } from './entities/saved-pose.entity';
import { YogaCategory } from './entities/yoga-category.entity';
import { YogaPose } from './entities/yoga-pose.entity';
import { YogaStyle } from './entities/yoga-style.entity';
import { SavedPosesController } from './saved-poses.controller';
import { YogaController } from './yoga.controller';
import { YogaService } from './yoga.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      YogaCategory,
      YogaStyle,
      YogaPose,
      PoseMedia,
      PoseStyle,
      SavedPose,
    ]),
    MediaModule,
  ],
  controllers: [YogaController, SavedPosesController],
  providers: [YogaService],
  exports: [YogaService, TypeOrmModule],
})
export class YogaModule {}
