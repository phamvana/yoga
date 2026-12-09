import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { StudiosService } from './studios.service';

describe('StudiosService (Phase 6 Studio Ownership & Verification)', () => {
  let service: StudiosService;
  let studioRepo: Record<string, jest.Mock>;

  beforeEach(() => {
    studioRepo = {
      findOne: jest.fn(),
      create: jest.fn((v) => ({ id: 'studio-1', createdAt: new Date(), ...v })),
      save: jest.fn((v) => Promise.resolve(v)),
    };
    service = new StudiosService(studioRepo as any);
  });

  it('never self-verifies a newly created studio', async () => {
    const created = await service.createStudio('owner-1', {
      name: 'Bình An Yoga',
      city: 'Đà Nẵng',
      submitForReview: true,
    });

    expect(created.status).toBe('PENDING');
    expect(created.isVerified).toBe(false);
  });

  it('blocks a studio owner from editing a studio owned by someone else', async () => {
    studioRepo.findOne.mockResolvedValueOnce({
      id: 'studio-1',
      ownerUserId: 'owner-2',
      name: 'An Nhiên Yoga',
      status: 'VERIFIED',
    });

    await expect(
      service.updateStudio('owner-1', false, 'studio-1', { name: 'Hacked' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('hides non-verified studios on public detail endpoint with 404', async () => {
    studioRepo.findOne.mockResolvedValueOnce(null);

    await expect(service.getVerifiedStudioDetail('studio-pending')).rejects.toThrow(
      NotFoundException,
    );
  });
});
