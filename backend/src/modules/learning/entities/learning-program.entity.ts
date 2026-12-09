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
import { ProgramLesson } from './program-lesson.entity';

@Entity({ name: 'learning_programs' })
export class LearningProgram {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'varchar', length: 220, unique: true })
  slug: string;

  @Column({ type: 'text' })
  summary: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ name: 'difficulty_level', type: 'varchar', length: 20 })
  difficultyLevel: ExperienceLevel;

  @Column({ name: 'goal_type', type: 'varchar', length: 40 })
  goalType: string;

  @Column({ name: 'estimated_days', type: 'smallint' })
  estimatedDays: number;

  @Column({ name: 'cover_storage_key', type: 'text', nullable: true })
  coverStorageKey: string | null;

  @Column({ name: 'review_status', type: 'varchar', length: 20, default: 'DRAFT' })
  reviewStatus: ReviewStatus;

  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy: string | null;

  @Column({ name: 'reviewed_by', type: 'uuid', nullable: true })
  reviewedBy: string | null;

  @Column({ name: 'published_at', type: 'timestamptz', nullable: true })
  publishedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @OneToMany(() => ProgramLesson, (pl) => pl.program)
  programLessons: ProgramLesson[];
}
