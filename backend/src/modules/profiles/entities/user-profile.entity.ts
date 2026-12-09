import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export type ExperienceLevel = 'BEGINNER' | 'BASIC' | 'INTERMEDIATE' | 'ADVANCED';

export interface PrivacySettings {
  profileVisibility: 'PUBLIC' | 'FOLLOWERS' | 'PRIVATE';
  practiceLogVisibility: 'PRIVATE' | 'FOLLOWERS' | 'PUBLIC';
}

@Entity({ name: 'user_profiles' })
export class UserProfile {
  @PrimaryColumn({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ type: 'text', nullable: true })
  bio: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  city: string | null;

  @Column({ name: 'country_code', type: 'char', length: 2, default: 'VN' })
  countryCode: string;

  @Column({ name: 'experience_level', type: 'varchar', length: 20, default: 'BEGINNER' })
  experienceLevel: ExperienceLevel;

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  goals: string[];

  @Column({ name: 'preferred_styles', type: 'jsonb', default: () => "'[]'::jsonb" })
  preferredStyles: string[];

  @Column({
    name: 'privacy_settings',
    type: 'jsonb',
    default: () =>
      '\'{"profileVisibility":"PUBLIC","practiceLogVisibility":"PRIVATE"}\'::jsonb',
  })
  privacySettings: PrivacySettings;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @OneToOne(() => User, (user) => user.profile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;
}
