import { Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { YogaPose } from './yoga-pose.entity';
import { YogaStyle } from './yoga-style.entity';

@Entity({ name: 'pose_styles' })
export class PoseStyle {
  @PrimaryColumn({ name: 'pose_id', type: 'uuid' })
  poseId: string;

  @PrimaryColumn({ name: 'style_id', type: 'uuid' })
  styleId: string;

  @ManyToOne(() => YogaPose, (pose) => pose.poseStyles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'pose_id' })
  pose: YogaPose;

  @ManyToOne(() => YogaStyle, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'style_id' })
  style: YogaStyle;
}
