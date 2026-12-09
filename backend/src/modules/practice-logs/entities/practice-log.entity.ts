import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { LearningProgram } from '../../learning/entities/learning-program.entity';
import { User } from '../../users/entities/user.entity';
import { YogaStyle } from '../../yoga/entities/yoga-style.entity';

export type PracticeLogVisibility = 'PRIVATE' | 'FOLLOWERS' | 'PUBLIC';

@Entity({ name: 'practice_logs' })
export class PracticeLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'practice_date', type: 'date' })
  practiceDate: string;

  @Column({ name: 'started_at', type: 'timestamptz', nullable: true })
  startedAt: Date | null;

  @Column({ name: 'duration_minutes', type: 'int' })
  durationMinutes: number;

  @Column({ name: 'style_id', type: 'uuid', nullable: true })
  styleId: string | null;

  @Column({ name: 'program_id', type: 'uuid', nullable: true })
  programId: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column({ type: 'varchar', length: 20, default: 'PRIVATE' })
  visibility: PracticeLogVisibility;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => YogaStyle, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'style_id' })
  style: YogaStyle | null;

  @ManyToOne(() => LearningProgram, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'program_id' })
  program: LearningProgram | null;
}
