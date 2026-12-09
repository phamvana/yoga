import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { TeacherCertificate } from './teacher-certificate.entity';

export type TeacherVerificationStatus =
  | 'NOT_SUBMITTED'
  | 'PENDING'
  | 'VERIFIED'
  | 'REJECTED'
  | 'SUSPENDED';

@Entity({ name: 'teacher_profiles' })
export class TeacherProfile {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid', unique: true })
  userId: string;

  @Column({ type: 'text', nullable: true })
  introduction: string | null;

  @Column({ name: 'experience_years', type: 'smallint', nullable: true })
  experienceYears: number | null;

  @Column({
    name: 'teaching_languages',
    type: 'jsonb',
    default: () => '\'["vi"]\'::jsonb',
  })
  teachingLanguages: string[];

  @Column({
    name: 'verification_status',
    type: 'varchar',
    length: 20,
    default: 'NOT_SUBMITTED',
  })
  verificationStatus: TeacherVerificationStatus;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @OneToMany(() => TeacherCertificate, (cert) => cert.teacher)
  certificates: TeacherCertificate[];
}
