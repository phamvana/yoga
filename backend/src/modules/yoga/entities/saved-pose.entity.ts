import {
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { YogaPose } from './yoga-pose.entity';

@Entity({ name: 'saved_poses' })
export class SavedPose {
  @PrimaryColumn({ name: 'user_id', type: 'uuid' })
  userId: string;

  @PrimaryColumn({ name: 'pose_id', type: 'uuid' })
  poseId: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => YogaPose, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'pose_id' })
  pose: YogaPose;
}
