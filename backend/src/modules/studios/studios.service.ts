import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreateStudioDto,
  ListStudiosQueryDto,
  UpdateStudioDto,
} from './dto/studios.dto';
import { Studio } from './entities/studio.entity';

@Injectable()
export class StudiosService {
  constructor(
    @InjectRepository(Studio)
    private readonly studioRepository: Repository<Studio>,
  ) {}

  async listVerifiedStudios(query: ListStudiosQueryDto) {
    const limit = query.limit ?? 20;

    const qb = this.studioRepository
      .createQueryBuilder('studio')
      .where('studio.status = :verified', { verified: 'VERIFIED' });

    if (query.q && query.q.trim().length > 0) {
      const term = `%${query.q.trim()}%`;
      qb.andWhere(
        '(studio.name ILIKE :term OR studio.description ILIKE :term OR studio.address ILIKE :term)',
        { term },
      );
    }

    if (query.city && query.city.trim().length > 0) {
      qb.andWhere('studio.city ILIKE :city', { city: `%${query.city.trim()}%` });
    }

    if (query.countryCode) {
      qb.andWhere('studio.country_code = :cc', { cc: query.countryCode.toUpperCase() });
    }

    qb.orderBy('studio.createdAt', 'DESC').take(limit);

    const rows = await qb.getMany();
    return rows.map((s) => this.mapStudioSummary(s));
  }

  async getVerifiedStudioDetail(studioId: string) {
    const studio = await this.studioRepository.findOne({
      where: { id: studioId, status: 'VERIFIED' },
      relations: {
        studioTeachers: { teacherUser: true },
      },
    });

    if (!studio) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy phòng tập hoặc phòng tập chưa được xác minh',
      });
    }

    const teachers = (studio.studioTeachers ?? [])
      .filter((st) => st.status === 'ACTIVE' && st.teacherUser && st.teacherUser.status === 'ACTIVE')
      .map((st) => ({
        userId: st.teacherUser.id,
        displayName: st.teacherUser.displayName,
        avatarUrl: st.teacherUser.avatarUrl,
      }));

    return {
      ...this.mapStudioSummary(studio),
      teachers,
    };
  }

  async listMyStudios(ownerUserId: string) {
    const rows = await this.studioRepository.find({
      where: { ownerUserId },
      order: { createdAt: 'DESC' },
    });
    return rows.map((s) => this.mapStudioSummary(s));
  }

  async createStudio(ownerUserId: string, dto: CreateStudioDto) {
    // Owner can NEVER self-verify studio; starts as PENDING or DRAFT
    const saved = await this.studioRepository.save(
      this.studioRepository.create({
        ownerUserId,
        name: dto.name.trim(),
        description: dto.description?.trim() ?? null,
        address: dto.address?.trim() ?? null,
        city: dto.city?.trim() ?? null,
        countryCode: dto.countryCode ?? 'VN',
        latitude: dto.latitude !== undefined ? String(dto.latitude) : null,
        longitude: dto.longitude !== undefined ? String(dto.longitude) : null,
        phone: dto.phone?.trim() ?? null,
        email: dto.email?.trim() ?? null,
        website: dto.website?.trim() ?? null,
        status: dto.submitForReview === false ? 'DRAFT' : 'PENDING',
      }),
    );

    return this.mapStudioSummary(saved);
  }

  async updateStudio(
    actorUserId: string,
    isAdmin: boolean,
    studioId: string,
    dto: UpdateStudioDto,
  ) {
    const studio = await this.studioRepository.findOne({ where: { id: studioId } });
    if (!studio) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy phòng tập',
      });
    }

    if (!isAdmin && studio.ownerUserId !== actorUserId) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'Bạn chỉ có quyền chỉnh sửa phòng tập do mình sở hữu',
      });
    }

    if (dto.name !== undefined) studio.name = dto.name.trim();
    if (dto.description !== undefined) studio.description = dto.description.trim();
    if (dto.address !== undefined) studio.address = dto.address.trim();
    if (dto.city !== undefined) studio.city = dto.city.trim();
    if (dto.phone !== undefined) studio.phone = dto.phone.trim();
    if (dto.email !== undefined) studio.email = dto.email.trim();
    if (dto.website !== undefined) studio.website = dto.website.trim();

    const saved = await this.studioRepository.save(studio);
    return this.mapStudioSummary(saved);
  }

  private mapStudioSummary(studio: Studio) {
    return {
      id: studio.id,
      ownerUserId: studio.ownerUserId,
      name: studio.name,
      description: studio.description,
      address: studio.address,
      city: studio.city,
      countryCode: studio.countryCode,
      latitude: studio.latitude ? Number(studio.latitude) : null,
      longitude: studio.longitude ? Number(studio.longitude) : null,
      phone: studio.phone,
      email: studio.email,
      website: studio.website,
      status: studio.status,
      isVerified: studio.status === 'VERIFIED',
      createdAt: studio.createdAt,
    };
  }
}
