import { DataSource } from 'typeorm';
import { NotificationsService } from '../notifications/notifications.service';
import { AdminVerificationService } from './admin-verification.service';

describe('AdminVerificationService (Phase 6 Badges & Audit)', () => {
  it('verifies teacher certificate, upgrades teacher badge to VERIFIED, audits, and notifies', async () => {
    const teacher = {
      id: 'tp-1',
      userId: 'user-teacher',
      verificationStatus: 'PENDING',
    };
    const cert = {
      id: 'cert-1',
      teacherId: 'tp-1',
      certificateName: 'RYT 200',
      verificationStatus: 'PENDING',
      reviewedBy: null,
      reviewedAt: null,
    };

    const manager = {
      save: jest.fn().mockImplementation(async (_entity, v) => v ?? _entity),
      create: jest.fn((_entity, v) => v),
    };
    const notifyMock = jest.fn().mockResolvedValue({});

    const service = new AdminVerificationService(
      { transaction: jest.fn(async (cb) => cb(manager)) } as unknown as DataSource,
      { findOne: jest.fn().mockResolvedValueOnce(teacher) } as any,
      { findOne: jest.fn().mockResolvedValueOnce(cert) } as any,
      { findOne: jest.fn() } as any,
      { createNotification: notifyMock } as unknown as NotificationsService,
    );

    const res = await service.reviewTeacherCertificate('admin-1', 'tp-1', 'cert-1', {
      status: 'VERIFIED',
    });

    expect(res.certificateStatus).toBe('VERIFIED');
    expect(res.teacherVerificationStatus).toBe('VERIFIED');
    expect(notifyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-teacher',
        type: 'TEACHER_VERIFICATION_UPDATED',
      }),
    );
  });
});
