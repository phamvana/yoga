import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Studio } from './studio.entity';

export type StudioTeacherStatus = 'PENDING' | 'ACTIVE' | 'INACTIVE';

@Entity({ name: 'studio_teachers' })
export class StudioTeacher {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'studio_id', type: 'uuid' })
  studioId: string;

  @Column({ name: 'teacher_user_id', type: 'uuid' })
  teacherUserId: string;

  @Column({ type: 'varchar', length: 20, default: 'ACTIVE' })
  status: StudioTeacherStatus;

  @Column({ name: 'joined_at', type: 'timestamptz', default: () => 'NOW()' })
  joinedAt: Date;

  @ManyToOne(() => Studio, (studio) => studio.studioTeachers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'studio_id' })
  studio: Studio;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'teacher_user_id' })
  teacherUser: User;
}
