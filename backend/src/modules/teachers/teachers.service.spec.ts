import { TeachersService } from './teachers.service';

describe('TeachersService (Phase 6 Verification & Content Proposal Rules)', () => {
  let service: TeachersService;
  let teacherRepo: Record<string, jest.Mock>;
  let certRepo: Record<string, jest.Mock>;
  let poseRepo: Record<string, jest.Mock>;

  beforeEach(() => {
    teacherRepo = {
      findOne: jest.fn(),
      create: jest.fn((v) => ({ id: 'tp-1', ...v })),
      save: jest.fn((v) => Promise.resolve(v)),
    };
    certRepo = {
      create: jest.fn((v) => ({ id: 'cert-1', createdAt: new Date(), ...v })),
      save: jest.fn((v) => Promise.resolve(v)),
    };
    poseRepo = {
      findOne: jest.fn(),
      create: jest.fn((v) => ({ id: 'pose-new', createdAt: new Date(), ...v })),
      save: jest.fn((v) => Promise.resolve(v)),
    };

    service = new TeachersService(
      teacherRepo as any,
      certRepo as any,
      { find: jest.fn() } as any,
      poseRepo as any,
    );
  });

  it('always creates new teacher profile as NOT_SUBMITTED (cannot self-verify)', async () => {
    teacherRepo.findOne.mockResolvedValueOnce(null);

    const saved = await service.upsertMyProfile('teacher-1', {
      introduction: 'Giáo viên Yoga 5 năm',
      experienceYears: 5,
    });

    expect(saved.verificationStatus).toBe('NOT_SUBMITTED');
  });

  it('forces submitted teacher certificate to PENDING status', async () => {
    teacherRepo.findOne.mockResolvedValueOnce({
      id: 'tp-1',
      userId: 'teacher-1',
      verificationStatus: 'NOT_SUBMITTED',
    });

    const cert = await service.submitCertificate('teacher-1', {
      certificateName: 'RYT 200',
      issuingOrganization: 'Yoga Alliance',
      documentStorageKey: 'uploads/certificate/2026/12/uuid.webp',
    });

    expect(cert.verificationStatus).toBe('PENDING');
  });

  it('forces teacher pose proposal into PENDING review queue', async () => {
    poseRepo.findOne.mockResolvedValueOnce(null);

    const submitted = await service.submitPoseProposal('teacher-1', {
      nameVi: 'Tư thế Chim Bồ Câu',
      slug: 'tu-the-chim-bo-cau',
      description: 'Mở khớp hông sâu',
      instructions: 'Bước 1...',
      precautions: 'Tránh nếu chấn thương gối',
      difficultyLevel: 'INTERMEDIATE',
    });

    expect(submitted.reviewStatus).toBe('PENDING');
  });
});
