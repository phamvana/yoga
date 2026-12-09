import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { YogaPose } from './yoga-pose.entity';

export type PoseMediaType = 'IMAGE' | 'VIDEO';
export type ExternalVideoProvider = 'YOUTUBE' | 'VIMEO';

@Entity({ name: 'pose_media' })
export class PoseMedia {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'pose_id', type: 'uuid' })
  poseId: string;

  @Column({ name: 'media_type', type: 'varchar', length: 20 })
  mediaType: PoseMediaType;

  @Column({ name: 'storage_key', type: 'text', nullable: true })
  storageKey: string | null;

  @Column({ name: 'external_provider', type: 'varchar', length: 20, nullable: true })
  externalProvider: ExternalVideoProvider | null;

  @Column({ name: 'external_url', type: 'text', nullable: true })
  externalUrl: string | null;

  @Column({ name: 'thumbnail_key', type: 'text', nullable: true })
  thumbnailKey: string | null;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @ManyToOne(() => YogaPose, (pose) => pose.media, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'pose_id' })
  pose: YogaPose;
}
