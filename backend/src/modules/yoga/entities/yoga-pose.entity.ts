import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ExperienceLevel } from '../../profiles/entities/user-profile.entity';
import { PoseMedia } from './pose-media.entity';
import { PoseStyle } from './pose-style.entity';
import { YogaCategory } from './yoga-category.entity';

export type ReviewStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'ARCHIVED';

@Entity({ name: 'yoga_poses' })
export class YogaPose {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'category_id', type: 'uuid', nullable: true })
  categoryId: string | null;

  @Column({ name: 'name_vi', type: 'varchar', length: 200 })
  nameVi: string;

  @Column({ name: 'sanskrit_name', type: 'varchar', length: 200, nullable: true })
  sanskritName: string | null;

  @Column({ type: 'varchar', length: 220, unique: true })
  slug: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'text' })
  instructions: string;

  @Column({ type: 'text', nullable: true })
  benefits: string | null;

  @Column({ type: 'text' })
  precautions: string;

  @Column({ name: 'difficulty_level', type: 'varchar', length: 20 })
  difficultyLevel: ExperienceLevel;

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

  @ManyToOne(() => YogaCategory, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'category_id' })
  category: YogaCategory | null;

  @OneToMany(() => PoseMedia, (media) => media.pose)
  media: PoseMedia[];

  @OneToMany(() => PoseStyle, (poseStyle) => poseStyle.pose)
  poseStyles: PoseStyle[];
}
