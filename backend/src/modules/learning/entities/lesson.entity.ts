import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ExperienceLevel } from '../../profiles/entities/user-profile.entity';
import { ReviewStatus } from '../../yoga/entities/yoga-pose.entity';
import { LessonPose } from './lesson-pose.entity';
import { ProgramLesson } from './program-lesson.entity';

export type LessonVideoProvider = 'YOUTUBE' | 'VIMEO' | 'STORAGE';

@Entity({ name: 'lessons' })
export class Lesson {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'text', nullable: true })
  summary: string | null;

  @Column({ type: 'text' })
  content: string;

  @Column({ name: 'video_provider', type: 'varchar', length: 20, nullable: true })
  videoProvider: LessonVideoProvider | null;

  @Column({ name: 'video_url', type: 'text', nullable: true })
  videoUrl: string | null;

  @Column({ name: 'video_storage_key', type: 'text', nullable: true })
  videoStorageKey: string | null;

  @Column({ name: 'duration_minutes', type: 'smallint' })
  durationMinutes: number;

  @Column({ name: 'difficulty_level', type: 'varchar', length: 20 })
  difficultyLevel: ExperienceLevel;

  @Column({ name: 'review_status', type: 'varchar', length: 20, default: 'DRAFT' })
  reviewStatus: ReviewStatus;

  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @OneToMany(() => ProgramLesson, (pl) => pl.lesson)
  programLessons: ProgramLesson[];

  @OneToMany(() => LessonPose, (lp) => lp.lesson)
  lessonPoses: LessonPose[];
}
