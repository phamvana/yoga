import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MediaService } from '../media/media.service';
import { ListPosesQueryDto } from './dto/yoga.dto';
import { SavedPose } from './entities/saved-pose.entity';
import { YogaCategory } from './entities/yoga-category.entity';
import { YogaPose } from './entities/yoga-pose.entity';
import { YogaStyle } from './entities/yoga-style.entity';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface PoseCursorPayload {
  publishedAt: string;
  id: string;
}

@Injectable()
export class YogaService {
  constructor(
    @InjectRepository(YogaCategory)
    private readonly categoryRepository: Repository<YogaCategory>,
    @InjectRepository(YogaStyle)
    private readonly styleRepository: Repository<YogaStyle>,
    @InjectRepository(YogaPose)
    private readonly poseRepository: Repository<YogaPose>,
    @InjectRepository(SavedPose)
    private readonly savedPoseRepository: Repository<SavedPose>,
    private readonly mediaService: MediaService,
  ) {}

  async listCategories() {
    return this.categoryRepository.find({
      where: { status: 'ACTIVE' },
      order: { sortOrder: 'ASC', nameVi: 'ASC' },
    });
  }

  async listStyles() {
    return this.styleRepository.find({
      where: { status: 'ACTIVE' },
      order: { nameVi: 'ASC' },
    });
  }

  async listApprovedPoses(query: ListPosesQueryDto) {
    const limit = query.limit ?? 20;

    const qb = this.poseRepository
      .createQueryBuilder('pose')
      .leftJoinAndSelect('pose.category', 'category')
      .leftJoinAndSelect('pose.poseStyles', 'poseStyle')
      .leftJoinAndSelect('poseStyle.style', 'style')
      .where('pose.review_status = :approved', { approved: 'APPROVED' });

    if (query.q && query.q.trim().length > 0) {
      const term = `%${query.q.trim()}%`;
      qb.andWhere(
        '(pose.name_vi ILIKE :term OR pose.sanskrit_name ILIKE :term OR pose.description ILIKE :term)',
        { term },
      );
    }

    if (query.difficulty) {
      qb.andWhere('pose.difficulty_level = :difficulty', {
        difficulty: query.difficulty,
      });
    }

    if (query.category) {
      if (UUID_REGEX.test(query.category)) {
        qb.andWhere('pose.category_id = :catId', { catId: query.category });
      } else {
        qb.andWhere('category.slug = :catSlug', { catSlug: query.category });
      }
    }

    if (query.style) {
      if (UUID_REGEX.test(query.style)) {
        qb.andWhere(
          `EXISTS (
            SELECT 1 FROM pose_styles ps
            WHERE ps.pose_id = pose.id AND ps.style_id = :styleId
          )`,
          { styleId: query.style },
        );
      } else {
        qb.andWhere(
          `EXISTS (
            SELECT 1 FROM pose_styles ps
            INNER JOIN yoga_styles ys ON ys.id = ps.style_id
            WHERE ps.pose_id = pose.id AND ys.slug = :styleSlug
          )`,
          { styleSlug: query.style },
        );
      }
    }

    if (query.cursor) {
      const decoded = this.decodeCursor(query.cursor);
      qb.andWhere(
        '(pose.published_at < :cursorDate OR (pose.published_at = :cursorDate AND pose.id < :cursorId))',
        {
          cursorDate: new Date(decoded.publishedAt),
          cursorId: decoded.id,
        },
      );
    }

    qb.orderBy('pose.publishedAt', 'DESC')
      .addOrderBy('pose.id', 'DESC')
      .take(limit + 1);

    const rows = await qb.getMany();
    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;

    const lastItem = items[items.length - 1];
    const nextCursor =
      hasMore && lastItem
        ? this.encodeCursor({
            publishedAt: (lastItem.publishedAt ?? lastItem.createdAt).toISOString(),
            id: lastItem.id,
          })
        : null;

    return {
      items: items.map((pose) => this.mapPoseSummary(pose)),
      nextCursor,
      hasMore,
    };
  }

  async getApprovedPoseDetail(idOrSlug: string) {
    const whereCondition = UUID_REGEX.test(idOrSlug)
      ? { id: idOrSlug, reviewStatus: 'APPROVED' as const }
      : { slug: idOrSlug, reviewStatus: 'APPROVED' as const };

    const pose = await this.poseRepository.findOne({
      where: whereCondition,
      relations: {
        category: true,
        media: true,
        poseStyles: { style: true },
      },
    });

    if (!pose) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy tư thế Yoga hoặc tư thế chưa được xuất bản',
      });
    }

    const relatedRows = pose.categoryId
      ? await this.poseRepository
          .createQueryBuilder('related')
          .leftJoinAndSelect('related.category', 'category')
          .leftJoinAndSelect('related.poseStyles', 'poseStyle')
          .leftJoinAndSelect('poseStyle.style', 'style')
          .where('related.review_status = :approved', { approved: 'APPROVED' })
          .andWhere('related.category_id = :categoryId', { categoryId: pose.categoryId })
          .andWhere('related.id <> :currentId', { currentId: pose.id })
          .orderBy('related.publishedAt', 'DESC')
          .take(4)
          .getMany()
      : [];

    const sortedMedia = [...(pose.media ?? [])].sort(
      (a, b) => a.sortOrder - b.sortOrder,
    );

    return {
      ...this.mapPoseSummary(pose),
      instructions: pose.instructions,
      benefits: pose.benefits,
      precautions: pose.precautions,
      media: sortedMedia.map((m) => ({
        id: m.id,
        mediaType: m.mediaType,
        storageKey: m.storageKey,
        url:
          m.mediaType === 'IMAGE'
            ? this.mediaService.resolvePublicUrl(m.storageKey)
            : m.externalUrl ?? this.mediaService.resolvePublicUrl(m.storageKey),
        externalProvider: m.externalProvider,
        thumbnailUrl: this.mediaService.resolvePublicUrl(m.thumbnailKey),
        sortOrder: m.sortOrder,
      })),
      relatedPoses: relatedRows.map((p) => this.mapPoseSummary(p)),
    };
  }

  async listSavedPoses(userId: string) {
    const saved = await this.savedPoseRepository
      .createQueryBuilder('sp')
      .innerJoinAndSelect('sp.pose', 'pose')
      .leftJoinAndSelect('pose.category', 'category')
      .leftJoinAndSelect('pose.poseStyles', 'poseStyle')
      .leftJoinAndSelect('poseStyle.style', 'style')
      .where('sp.user_id = :userId', { userId })
      .andWhere('pose.review_status = :approved', { approved: 'APPROVED' })
      .orderBy('sp.createdAt', 'DESC')
      .getMany();

    return saved.map((entry) => ({
      savedAt: entry.createdAt,
      pose: this.mapPoseSummary(entry.pose),
    }));
  }

  async savePose(userId: string, poseId: string) {
    const pose = await this.poseRepository.findOne({ where: { id: poseId } });
    if (!pose) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy tư thế Yoga',
      });
    }
    if (pose.reviewStatus !== 'APPROVED') {
      throw new BadRequestException({
        code: 'CONTENT_NOT_APPROVED',
        message: 'Không thể lưu tư thế chưa được phê duyệt',
      });
    }

    const existing = await this.savedPoseRepository.findOne({
      where: { userId, poseId },
    });
    if (!existing) {
      await this.savedPoseRepository.save(
        this.savedPoseRepository.create({ userId, poseId }),
      );
    }

    return { saved: true, poseId };
  }

  async unsavePose(userId: string, poseId: string) {
    await this.savedPoseRepository.delete({ userId, poseId });
    return { saved: false, poseId };
  }

  encodeCursor(payload: PoseCursorPayload): string {
    return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  }

  decodeCursor(cursor: string): PoseCursorPayload {
    try {
      const parsed = JSON.parse(
        Buffer.from(cursor, 'base64url').toString('utf8'),
      ) as Partial<PoseCursorPayload>;
      if (
        !parsed.publishedAt ||
        !parsed.id ||
        !UUID_REGEX.test(parsed.id) ||
        Number.isNaN(Date.parse(parsed.publishedAt))
      ) {
        throw new Error('Malformed cursor');
      }
      return { publishedAt: parsed.publishedAt, id: parsed.id };
    } catch {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Cursor phân trang không hợp lệ',
      });
    }
  }

  private mapPoseSummary(pose: YogaPose) {
    return {
      id: pose.id,
      slug: pose.slug,
      nameVi: pose.nameVi,
      sanskritName: pose.sanskritName,
      description: pose.description,
      difficultyLevel: pose.difficultyLevel,
      coverUrl: this.mediaService.resolvePublicUrl(pose.coverStorageKey),
      category: pose.category
        ? {
            id: pose.category.id,
            slug: pose.category.slug,
            nameVi: pose.category.nameVi,
          }
        : null,
      styles: (pose.poseStyles ?? [])
        .map((ps) => ps.style)
        .filter(Boolean)
        .map((st) => ({
          id: st.id,
          slug: st.slug,
          nameVi: st.nameVi,
        })),
      publishedAt: pose.publishedAt,
    };
  }
}
