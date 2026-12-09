import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { Studio } from '../studios/entities/studio.entity';
import { TeacherCertificate } from '../teachers/entities/teacher-certificate.entity';
import { TeacherProfile } from '../teachers/entities/teacher-profile.entity';
import {
  ReviewStudioStatusDto,
  ReviewTeacherCertificateDto,
} from './dto/admin-verification.dto';

@Injectable()
export class AdminVerificationService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(TeacherProfile)
    private readonly teacherProfileRepository: Repository<TeacherProfile>,
    @InjectRepository(TeacherCertificate)
    private readonly certificateRepository: Repository<TeacherCertificate>,
    @InjectRepository(Studio)
    private readonly studioRepository: Repository<Studio>,
    private readonly notificationsService: NotificationsService,
  ) {}

  async reviewTeacherCertificate(
    actorUserId: string,
    teacherProfileId: string,
    certificateId: string,
    dto: ReviewTeacherCertificateDto,
  ) {
    const teacher = await this.teacherProfileRepository.findOne({
      where: { id: teacherProfileId },
    });
    if (!teacher) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy hồ sơ giáo viên',
      });
    }

    const certificate = await this.certificateRepository.findOne({
      where: { id: certificateId, teacherId: teacher.id },
    });
    if (!certificate) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy chứng chỉ giáo viên',
      });
    }

    const now = new Date();
    const result = await this.dataSource.transaction(async (manager) => {
      certificate.verificationStatus = dto.status;
      certificate.reviewedBy = actorUserId;
      certificate.reviewedAt = now;
      await manager.save(TeacherCertificate, certificate);

      if (dto.status === 'VERIFIED') {
        teacher.verificationStatus = 'VERIFIED';
        await manager.save(TeacherProfile, teacher);
      } else if (teacher.verificationStatus !== 'VERIFIED') {
        teacher.verificationStatus = 'REJECTED';
        await manager.save(TeacherProfile, teacher);
      }

      await manager.save(
        manager.create(AuditLog, {
          actorUserId,
          action: 'TEACHER_CERTIFICATE_REVIEWED',
          entityType: 'teacher_certificates',
          entityId: certificate.id,
          metadata: {
            teacherProfileId: teacher.id,
            status: dto.status,
            note: dto.note ?? null,
          },
        }),
      );

      return {
        certificateId: certificate.id,
        certificateStatus: certificate.verificationStatus,
        teacherVerificationStatus: teacher.verificationStatus,
      };
    });

    await this.notificationsService.createNotification({
      userId: teacher.userId,
      type: 'TEACHER_VERIFICATION_UPDATED',
      title:
        dto.status === 'VERIFIED'
          ? 'Hồ sơ giáo viên đã được xác minh'
          : 'Chứng chỉ giảng dạy chưa được duyệt',
      body:
        dto.status === 'VERIFIED'
          ? 'Chúc mừng! Huy hiệu giáo viên đã xác minh đã được kích hoạt trên hồ sơ của bạn.'
          : `Chứng chỉ "${certificate.certificateName}" chưa được duyệt${dto.note ? `: ${dto.note}` : '.'}`,
      referenceType: 'TEACHER',
      referenceId: teacher.id,
    });

    return result;
  }

  async reviewStudioStatus(
    actorUserId: string,
    studioId: string,
    dto: ReviewStudioStatusDto,
  ) {
    const studio = await this.studioRepository.findOne({ where: { id: studioId } });
    if (!studio) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy hồ sơ phòng tập',
      });
    }

    const previousStatus = studio.status;
    await this.dataSource.transaction(async (manager) => {
      studio.status = dto.status;
      await manager.save(Studio, studio);

      await manager.save(
        manager.create(AuditLog, {
          actorUserId,
          action: 'STUDIO_STATUS_UPDATED',
          entityType: 'studios',
          entityId: studio.id,
          metadata: {
            previousStatus,
            newStatus: dto.status,
            reason: dto.reason ?? null,
          },
        }),
      );
    });

    await this.notificationsService.createNotification({
      userId: studio.ownerUserId,
      type: 'STUDIO_STATUS_UPDATED',
      title:
        dto.status === 'VERIFIED'
          ? 'Phòng tập đã được xác minh'
          : 'Cập nhật trạng thái hồ sơ phòng tập',
      body:
        dto.status === 'VERIFIED'
          ? `Phòng tập "${studio.name}" đã được xác minh và hiển thị trên thư mục công khai.`
          : `Hồ sơ phòng tập "${studio.name}" đã chuyển sang trạng thái ${dto.status}.`,
      referenceType: 'STUDIO',
      referenceId: studio.id,
    });

    return {
      id: studio.id,
      status: studio.status,
      isVerified: studio.status === 'VERIFIED',
    };
  }
}
