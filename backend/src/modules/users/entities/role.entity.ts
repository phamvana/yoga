import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { RoleName } from '../../../common/enums/role.enum';

@Entity({ name: 'roles' })
export class Role {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 30, unique: true })
  name: RoleName;

  @Column({ type: 'text', nullable: true })
  description: string | null;
}
