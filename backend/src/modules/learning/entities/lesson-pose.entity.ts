import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { YogaPose } from '../../yoga/entities/yoga-pose.entity';
import { Lesson } from './lesson.entity';

@Entity({ name: 'lesson_poses' })
export class LessonPose {
  @PrimaryColumn({ name: 'lesson_id', type: 'uuid' })
  lessonId: string;

  @PrimaryColumn({ name: 'pose_id', type: 'uuid' })
  poseId: string;

  @Column({ name: 'sequence_no', type: 'int' })
  sequenceNo: number;

  @Column({ name: 'hold_seconds', type: 'int', nullable: true })
  holdSeconds: number | null;

  @ManyToOne(() => Lesson, (l) => l.lessonPoses, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lesson_id' })
  lesson: Lesson;

  @ManyToOne(() => YogaPose, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'pose_id' })
  pose: YogaPose;
}
