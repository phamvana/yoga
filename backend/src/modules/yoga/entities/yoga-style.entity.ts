import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { CatalogStatus } from './yoga-category.entity';

@Entity({ name: 'yoga_styles' })
export class YogaStyle {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'name_vi', type: 'varchar', length: 100 })
  nameVi: string;

  @Column({ type: 'varchar', length: 120, unique: true })
  slug: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 20, default: 'ACTIVE' })
  status: CatalogStatus;
}
