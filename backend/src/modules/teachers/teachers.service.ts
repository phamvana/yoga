import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StudioTeacher } from '../studios/entities/studio-teacher.entity';
import { YogaPose } from '../yoga/entities/yoga-pose.entity';
import {
  ListTeachersQueryDto,
  SubmitCertificateDto,
  SubmitPoseProposalDto,
  UpsertTeacherProfileDto,
} from './dto/teachers.dto';
import { TeacherCertificate } from './entities/teacher-certificate.entity';
import { TeacherProfile } from './entities/teacher-profile.entity';

@Injectable()
export class TeachersService {
  constructor(
    @InjectRepository(TeacherProfile)
    private readonly teacherProfileRepository: Repository<TeacherProfile>,
    @InjectRepository(TeacherCertificate)
    private readonly certificateRepository: Repository<TeacherCertificate>,
    @InjectRepository(StudioTeacher)
    private readonly studioTeacherRepository: Repository<StudioTeacher>,
    @InjectRepository(YogaPose)
    private readonly poseRepository: Repository<YogaPose>,
  ) {}

  async listTeachers(query: ListTeachersQueryDto) {
    const limit = query.limit ?? 20;

    const qb = this.teacherProfileRepository
      .createQueryBuilder('tp')
      .innerJoinAndSelect('tp.user', 'user')
      .leftJoinAndSelect('user.profile', 'profile')
      .where('user.status = :active', { active: 'ACTIVE' })
      .andWhere('user.deleted_at IS NULL')
      .andWhere('tp.verification_status <> :suspended', { suspended: 'SUSPENDED' });

    if (query.verifiedOnly === 'true') {
      qb.andWhere('tp.verification_status = :verified', { verified: 'VERIFIED' });
    }

    if (query.q && query.q.trim().length > 0) {
      const term = `%${query.q.trim()}%`;
      qb.andWhere('(user.display_name ILIKE :term OR tp.introduction ILIKE :term)', {
        term,
      });
    }

    if (query.city && query.city.trim().length > 0) {
      qb.andWhere('profile.city ILIKE :city', { city: `%${query.city.trim()}%` });
    }

    qb.orderBy('tp.createdAt', 'DESC').take(limit);

    const rows = await qb.getMany();
    return rows.map((tp) => this.mapPublicTeacherSummary(tp));
  }

  async getTeacherDetail(teacherIdOrUserId: string) {
    const tp = await this.teacherProfileRepository.findOne({
      where: [{ id: teacherIdOrUserId }, { userId: teacherIdOrUserId }],
      relations: {
        user: { profile: true },
        certificates: true,
      },
    });

    if (
      !tp ||
      !tp.user ||
      tp.user.status !== 'ACTIVE' ||
      tp.user.deletedAt !== null ||
      tp.verificationStatus === 'SUSPENDED'
    ) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy hồ sơ giáo viên',
      });
    }

    const studioLinks = await this.studioTeacherRepository.find({
      where: { teacherUserId: tp.userId, status: 'ACTIVE' },
      relations: { studio: true },
    });

    const verifiedStudios = studioLinks
      .filter((link) => link.studio && link.studio.status === 'VERIFIED')
      .map((link) => ({
        id: link.studio.id,
        name: link.studio.name,
        city: link.studio.city,
        address: link.studio.address,
      }));

    // Only expose verified certificates' public metadata (never documentStorageKey)
    const verifiedCertificates = (tp.certificates ?? [])
      .filter((c) => c.verificationStatus === 'VERIFIED')
      .map((c) => ({
        id: c.id,
        certificateName: c.certificateName,
        issuingOrganization: c.issuingOrganization,
        issueDate: c.issueDate,
      }));

    return {
      ...this.mapPublicTeacherSummary(tp),
      verifiedCertificates,
      studios: verifiedStudios,
    };
  }

  async getMyTeacherWorkspace(userId: string) {
    const tp = await this.teacherProfileRepository.findOne({
      where: { userId },
      relations: {
        user: { profile: true },
        certificates: true,
      },
    });

    const submittedPoses = await this.poseRepository.find({
      where: { createdBy: userId },
      order: { createdAt: 'DESC' },
      take: 30,
    });

    return {
      profile: tp
        ? {
            id: tp.id,
            userId: tp.userId,
            displayName: tp.user?.displayName ?? null,
            city: tp.user?.profile?.city ?? null,
            introduction: tp.introduction,
            experienceYears: tp.experienceYears,
            teachingLanguages: tp.teachingLanguages,
            verificationStatus: tp.verificationStatus,
            isVerifiedBadge: tp.verificationStatus === 'VERIFIED',
            certificates: (tp.certificates ?? [])
              .slice()
              .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
              .map((c) => ({
                id: c.id,
                certificateName: c.certificateName,
                issuingOrganization: c.issuingOrganization,
                issueDate: c.issueDate,
                expiryDate: c.expiryDate,
                verificationStatus: c.verificationStatus,
                createdAt: c.createdAt,
              })),
          }
        : null,
      submittedPoses: submittedPoses.map((p) => ({
        id: p.id,
        slug: p.slug,
        nameVi: p.nameVi,
        sanskritName: p.sanskritName,
        difficultyLevel: p.difficultyLevel,
        reviewStatus: p.reviewStatus,
        createdAt: p.createdAt,
      })),
    };
  }

  async upsertMyProfile(userId: string, dto: UpsertTeacherProfileDto) {
    let profile = await this.teacherProfileRepository.findOne({
      where: { userId },
    });

    if (!profile) {
      profile = this.teacherProfileRepository.create({
        userId,
        introduction: dto.introduction?.trim() ?? null,
        experienceYears: dto.experienceYears ?? null,
        teachingLanguages: dto.teachingLanguages ?? ['vi'],
        // Teacher can NEVER self-verify
        verificationStatus: 'NOT_SUBMITTED',
      });
    } else {
      if (dto.introduction !== undefined) {
        profile.introduction = dto.introduction.trim();
      }
      if (dto.experienceYears !== undefined) {
        profile.experienceYears = dto.experienceYears;
      }
      if (dto.teachingLanguages !== undefined) {
        profile.teachingLanguages = dto.teachingLanguages;
      }
    }

    return this.teacherProfileRepository.save(profile);
  }

  async submitCertificate(userId: string, dto: SubmitCertificateDto) {
    let teacherProfile = await this.teacherProfileRepository.findOne({
      where: { userId },
    });

    if (!teacherProfile) {
      teacherProfile = await this.teacherProfileRepository.save(
        this.teacherProfileRepository.create({
          userId,
          teachingLanguages: ['vi'],
          verificationStatus: 'PENDING',
        }),
      );
    } else if (
      teacherProfile.verificationStatus === 'NOT_SUBMITTED' ||
      teacherProfile.verificationStatus === 'REJECTED'
    ) {
      teacherProfile.verificationStatus = 'PENDING';
      await this.teacherProfileRepository.save(teacherProfile);
    }

    // Certificates always start in PENDING; only Admin can verify
    const cert = await this.certificateRepository.save(
      this.certificateRepository.create({
        teacherId: teacherProfile.id,
        certificateName: dto.certificateName.trim(),
        issuingOrganization: dto.issuingOrganization.trim(),
        issueDate: dto.issueDate ?? null,
        expiryDate: dto.expiryDate ?? null,
        documentStorageKey: dto.documentStorageKey.trim(),
        verificationStatus: 'PENDING',
      }),
    );

    return {
      id: cert.id,
      teacherProfileId: teacherProfile.id,
      certificateName: cert.certificateName,
      issuingOrganization: cert.issuingOrganization,
      verificationStatus: cert.verificationStatus,
      createdAt: cert.createdAt,
    };
  }

  async submitPoseProposal(userId: string, dto: SubmitPoseProposalDto) {
    const conflict = await this.poseRepository.findOne({
      where: { slug: dto.slug.trim() },
    });
    if (conflict) {
      throw new ConflictException({
        code: 'CONFLICT',
        message: 'Slug tư thế đã tồn tại',
      });
    }

    // Teacher proposals ALWAYS require Editor/Admin approval before public display
    const saved = await this.poseRepository.save(
      this.poseRepository.create({
        categoryId: dto.categoryId ?? null,
        nameVi: dto.nameVi.trim(),
        sanskritName: dto.sanskritName?.trim() ?? null,
        slug: dto.slug.trim(),
        description: dto.description.trim(),
        instructions: dto.instructions.trim(),
        benefits: dto.benefits?.trim() ?? null,
        precautions: dto.precautions.trim(),
        difficultyLevel: dto.difficultyLevel,
        reviewStatus: 'PENDING',
        createdBy: userId,
        publishedAt: null,
      }),
    );

    return {
      id: saved.id,
      slug: saved.slug,
      nameVi: saved.nameVi,
      reviewStatus: saved.reviewStatus,
      createdAt: saved.createdAt,
    };
  }

  private mapPublicTeacherSummary(tp: TeacherProfile) {
    return {
      id: tp.id,
      userId: tp.userId,
      displayName: tp.user.displayName,
      avatarUrl: tp.user.avatarUrl,
      city: tp.user.profile?.city ?? null,
      countryCode: tp.user.countryCode,
      introduction: tp.introduction,
      experienceYears: tp.experienceYears,
      teachingLanguages: tp.teachingLanguages,
      verificationStatus: tp.verificationStatus,
      isVerifiedBadge: tp.verificationStatus === 'VERIFIED',
    };
  }
}
