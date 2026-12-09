import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { TeacherProfile } from './teacher-profile.entity';

export type CertificateVerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

@Entity({ name: 'teacher_certificates' })
export class TeacherCertificate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'teacher_id', type: 'uuid' })
  teacherId: string;

  @Column({ name: 'certificate_name', type: 'varchar', length: 200 })
  certificateName: string;

  @Column({ name: 'issuing_organization', type: 'varchar', length: 200 })
  issuingOrganization: string;

  @Column({ name: 'issue_date', type: 'date', nullable: true })
  issueDate: string | null;

  @Column({ name: 'expiry_date', type: 'date', nullable: true })
  expiryDate: string | null;

  @Column({ name: 'document_storage_key', type: 'text' })
  documentStorageKey: string;

  @Column({
    name: 'verification_status',
    type: 'varchar',
    length: 20,
    default: 'PENDING',
  })
  verificationStatus: CertificateVerificationStatus;

  @Column({ name: 'reviewed_by', type: 'uuid', nullable: true })
  reviewedBy: string | null;

  @Column({ name: 'reviewed_at', type: 'timestamptz', nullable: true })
  reviewedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => TeacherProfile, (teacher) => teacher.certificates, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'teacher_id' })
  teacher: TeacherProfile;
}
