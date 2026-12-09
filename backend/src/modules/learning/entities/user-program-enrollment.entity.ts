import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { LearningProgram } from './learning-program.entity';

export type EnrollmentStatus = 'ACTIVE' | 'COMPLETED' | 'PAUSED';

@Entity({ name: 'user_program_enrollments' })
export class UserProgramEnrollment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'program_id', type: 'uuid' })
  programId: string;

  @Column({ type: 'varchar', length: 20, default: 'ACTIVE' })
  status: EnrollmentStatus;

  @Column({ name: 'started_at', type: 'timestamptz', default: () => 'NOW()' })
  startedAt: Date;

  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt: Date | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => LearningProgram, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'program_id' })
  program: LearningProgram;
}
