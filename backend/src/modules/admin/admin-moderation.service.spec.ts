import { DataSource } from 'typeorm';
import { AdminModerationService } from './admin-moderation.service';

describe('AdminModerationService (Phase 5 Report Handling & Audit)', () => {
  it('hides reported post and records REPORT_REVIEWED in audit_logs', async () => {
    const report = {
      id: 'rep-1',
      targetType: 'POST',
      targetId: 'post-99',
      status: 'PENDING',
      reviewedBy: null,
      reviewedAt: null,
    };

    const manager = {
      update: jest.fn().mockResolvedValue({}),
      save: jest.fn().mockImplementation(async (_entity, v) => v ?? _entity),
      create: jest.fn((_entity, v) => v),
    };

    const service = new AdminModerationService(
      { transaction: jest.fn(async (cb) => cb(manager)) } as unknown as DataSource,
      { findOne: jest.fn().mockResolvedValueOnce(report) } as any,
      {} as any,
      {} as any,
    );

    const result = await service.reviewReport('mod-1', 'rep-1', {
      status: 'RESOLVED',
      action: 'HIDE_POST',
      note: 'Nội dung quảng cáo spam',
    });

    expect(result.status).toBe('RESOLVED');
    expect(manager.update).toHaveBeenCalledWith(
      expect.anything(),
      { id: 'post-99' },
      { status: 'HIDDEN' },
    );
    expect(manager.create).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        actorUserId: 'mod-1',
        action: 'REPORT_REVIEWED',
      }),
    );
  });
});
