import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { assertAllowedVideoEmbedUrl } from '../../common/utils/media-validation.util';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { LessonPose } from '../learning/entities/lesson-pose.entity';
import { PoseMedia } from '../yoga/entities/pose-media.entity';
import { PoseStyle } from '../yoga/entities/pose-style.entity';
import { SavedPose } from '../yoga/entities/saved-pose.entity';
import { YogaCategory } from '../yoga/entities/yoga-category.entity';
import { ReviewStatus, YogaPose } from '../yoga/entities/yoga-pose.entity';
import { YogaStyle } from '../yoga/entities/yoga-style.entity';
import {
  CreateYogaCategoryDto,
  CreateYogaPoseDto,
  CreateYogaStyleDto,
  PoseMediaInputDto,
  UpdateYogaCategoryDto,
  UpdateYogaPoseDto,
  UpdateYogaStyleDto,
} from './dto/admin-yoga.dto';

@Injectable()
export class AdminYogaService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(YogaCategory)
    private readonly categoryRepository: Repository<YogaCategory>,
    @InjectRepository(YogaStyle)
    private readonly styleRepository: Repository<YogaStyle>,
    @InjectRepository(YogaPose)
    private readonly poseRepository: Repository<YogaPose>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
  ) {}

  async createCategory(actorUserId: string, dto: CreateYogaCategoryDto) {
    const existing = await this.categoryRepository.findOne({
      where: { slug: dto.slug },
    });
    if (existing) {
      throw new ConflictException({
        code: 'CONFLICT',
        message: 'Slug danh mục đã tồn tại',
      });
    }

    const saved = await this.categoryRepository.save(
      this.categoryRepository.create({
        parentId: dto.parentId ?? null,
        nameVi: dto.nameVi.trim(),
        slug: dto.slug.trim(),
        description: dto.description?.trim() ?? null,
        sortOrder: dto.sortOrder ?? 0,
        status: dto.status ?? 'ACTIVE',
      }),
    );

    await this.writeAudit(actorUserId, 'YOGA_CATEGORY_CREATED', 'yoga_categories', saved.id, {
      slug: saved.slug,
    });
    return saved;
  }

  async updateCategory(
    actorUserId: string,
    id: string,
    dto: UpdateYogaCategoryDto,
  ) {
    const category = await this.categoryRepository.findOne({ where: { id } });
    if (!category) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy danh mục',
      });
    }

    if (dto.parentId !== undefined) category.parentId = dto.parentId;
    if (dto.nameVi !== undefined) category.nameVi = dto.nameVi.trim();
    if (dto.description !== undefined) category.description = dto.description.trim();
    if (dto.sortOrder !== undefined) category.sortOrder = dto.sortOrder;
    if (dto.status !== undefined) category.status = dto.status;

    const saved = await this.categoryRepository.save(category);
    await this.writeAudit(actorUserId, 'YOGA_CATEGORY_UPDATED', 'yoga_categories', saved.id, {
      status: saved.status,
    });
    return saved;
  }

  async createStyle(actorUserId: string, dto: CreateYogaStyleDto) {
    const existing = await this.styleRepository.findOne({
      where: { slug: dto.slug },
    });
    if (existing) {
      throw new ConflictException({
        code: 'CONFLICT',
        message: 'Slug phong cách Yoga đã tồn tại',
      });
    }

    const saved = await this.styleRepository.save(
      this.styleRepository.create({
        nameVi: dto.nameVi.trim(),
        slug: dto.slug.trim(),
        description: dto.description?.trim() ?? null,
        status: dto.status ?? 'ACTIVE',
      }),
    );

    await this.writeAudit(actorUserId, 'YOGA_STYLE_CREATED', 'yoga_styles', saved.id, {
      slug: saved.slug,
    });
    return saved;
  }

  async updateStyle(actorUserId: string, id: string, dto: UpdateYogaStyleDto) {
    const style = await this.styleRepository.findOne({ where: { id } });
    if (!style) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy phong cách Yoga',
      });
    }

    if (dto.nameVi !== undefined) style.nameVi = dto.nameVi.trim();
    if (dto.description !== undefined) style.description = dto.description.trim();
    if (dto.status !== undefined) style.status = dto.status;

    const saved = await this.styleRepository.save(style);
    await this.writeAudit(actorUserId, 'YOGA_STYLE_UPDATED', 'yoga_styles', saved.id, {
      status: saved.status,
    });
    return saved;
  }

  async listPosesForReview(reviewStatus?: ReviewStatus) {
    return this.poseRepository.find({
      where: reviewStatus ? { reviewStatus } : {},
      relations: { category: true, poseStyles: { style: true }, media: true },
      order: { updatedAt: 'DESC' },
      take: 100,
    });
  }

  async createPose(actorUserId: string, dto: CreateYogaPoseDto) {
    const existing = await this.poseRepository.findOne({ where: { slug: dto.slug } });
    if (existing) {
      throw new ConflictException({
        code: 'CONFLICT',
        message: 'Slug tư thế đã tồn tại',
      });
    }

    const validatedMedia = this.validatePoseMediaList(dto.media ?? []);

    const savedPose = await this.dataSource.transaction(async (manager) => {
      const pose = await manager.save(
        manager.create(YogaPose, {
          categoryId: dto.categoryId ?? null,
          nameVi: dto.nameVi.trim(),
          sanskritName: dto.sanskritName?.trim() ?? null,
          slug: dto.slug.trim(),
          description: dto.description.trim(),
          instructions: dto.instructions.trim(),
          benefits: dto.benefits?.trim() ?? null,
          precautions: dto.precautions.trim(),
          difficultyLevel: dto.difficultyLevel,
          coverStorageKey: dto.coverStorageKey ?? null,
          reviewStatus: dto.initialStatus ?? 'PENDING',
          createdBy: actorUserId,
        }),
      );

      if (dto.styleIds && dto.styleIds.length > 0) {
        const uniqueStyleIds = [...new Set(dto.styleIds)];
        await manager.save(
          uniqueStyleIds.map((styleId) =>
            manager.create(PoseStyle, { poseId: pose.id, styleId }),
          ),
        );
      }

      if (validatedMedia.length > 0) {
        await manager.save(
          validatedMedia.map((m, idx) =>
            manager.create(PoseMedia, {
              poseId: pose.id,
              mediaType: m.mediaType,
              storageKey: m.storageKey,
              externalProvider: m.externalProvider,
              externalUrl: m.externalUrl,
              thumbnailKey: m.thumbnailKey,
              sortOrder: m.sortOrder ?? idx,
            }),
          ),
        );
      }

      await manager.save(
        manager.create(AuditLog, {
          actorUserId,
          action: 'YOGA_POSE_CREATED',
          entityType: 'yoga_poses',
          entityId: pose.id,
          metadata: { slug: pose.slug, reviewStatus: pose.reviewStatus },
        }),
      );

      return pose;
    });

    return this.poseRepository.findOne({
      where: { id: savedPose.id },
      relations: { category: true, poseStyles: { style: true }, media: true },
    });
  }

  async updatePose(actorUserId: string, id: string, dto: UpdateYogaPoseDto) {
    const pose = await this.poseRepository.findOne({ where: { id } });
    if (!pose) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy tư thế Yoga',
      });
    }

    const validatedMedia =
      dto.media !== undefined ? this.validatePoseMediaList(dto.media) : undefined;

    await this.dataSource.transaction(async (manager) => {
      if (dto.categoryId !== undefined) pose.categoryId = dto.categoryId;
      if (dto.nameVi !== undefined) pose.nameVi = dto.nameVi.trim();
      if (dto.sanskritName !== undefined) pose.sanskritName = dto.sanskritName.trim();
      if (dto.description !== undefined) pose.description = dto.description.trim();
      if (dto.instructions !== undefined) pose.instructions = dto.instructions.trim();
      if (dto.benefits !== undefined) pose.benefits = dto.benefits.trim();
      if (dto.precautions !== undefined) pose.precautions = dto.precautions.trim();
      if (dto.difficultyLevel !== undefined) pose.difficultyLevel = dto.difficultyLevel;
      if (dto.coverStorageKey !== undefined) pose.coverStorageKey = dto.coverStorageKey;

      await manager.save(YogaPose, pose);

      if (dto.styleIds !== undefined) {
        await manager.delete(PoseStyle, { poseId: pose.id });
        const uniqueStyleIds = [...new Set(dto.styleIds)];
        if (uniqueStyleIds.length > 0) {
          await manager.save(
            uniqueStyleIds.map((styleId) =>
              manager.create(PoseStyle, { poseId: pose.id, styleId }),
            ),
          );
        }
      }

      if (validatedMedia !== undefined) {
        await manager.delete(PoseMedia, { poseId: pose.id });
        if (validatedMedia.length > 0) {
          await manager.save(
            validatedMedia.map((m, idx) =>
              manager.create(PoseMedia, {
                poseId: pose.id,
                mediaType: m.mediaType,
                storageKey: m.storageKey,
                externalProvider: m.externalProvider,
                externalUrl: m.externalUrl,
                thumbnailKey: m.thumbnailKey,
                sortOrder: m.sortOrder ?? idx,
              }),
            ),
          );
        }
      }

      await manager.save(
        manager.create(AuditLog, {
          actorUserId,
          action: 'YOGA_POSE_UPDATED',
          entityType: 'yoga_poses',
          entityId: pose.id,
          metadata: { reviewStatus: pose.reviewStatus },
        }),
      );
    });

    return this.poseRepository.findOne({
      where: { id: pose.id },
      relations: { category: true, poseStyles: { style: true }, media: true },
    });
  }

  async deletePose(actorUserId: string, id: string) {
    const pose = await this.poseRepository.findOne({ where: { id } });
    if (!pose) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy tư thế Yoga',
      });
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.delete(LessonPose, { poseId: pose.id });
      await manager.delete(SavedPose, { poseId: pose.id });
      await manager.delete(PoseStyle, { poseId: pose.id });
      await manager.delete(PoseMedia, { poseId: pose.id });
      await manager.delete(YogaPose, { id: pose.id });
      await manager.save(
        manager.create(AuditLog, {
          actorUserId,
          action: 'YOGA_POSE_DELETED',
          entityType: 'yoga_poses',
          entityId: pose.id,
          metadata: { slug: pose.slug, nameVi: pose.nameVi },
        }),
      );
    });

    return { id: pose.id, deleted: true };
  }

  async approveContent(actorUserId: string, type: string, id: string) {
    if (type !== 'pose') {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: `Loại nội dung "${type}" chưa hỗ trợ ở Giai đoạn 3 (hiện hỗ trợ: pose)`,
      });
    }

    const pose = await this.poseRepository.findOne({ where: { id } });
    if (!pose) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy tư thế Yoga cần duyệt',
      });
    }

    const previousStatus = pose.reviewStatus;
    pose.reviewStatus = 'APPROVED';
    pose.reviewedBy = actorUserId;
    pose.publishedAt = pose.publishedAt ?? new Date();

    const saved = await this.poseRepository.save(pose);
    await this.writeAudit(actorUserId, 'CONTENT_APPROVED', 'yoga_poses', saved.id, {
      previousStatus,
      newStatus: saved.reviewStatus,
    });

    return {
      id: saved.id,
      type,
      reviewStatus: saved.reviewStatus,
      publishedAt: saved.publishedAt,
    };
  }

  async rejectContent(
    actorUserId: string,
    type: string,
    id: string,
    reason: string,
  ) {
    if (type !== 'pose') {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: `Loại nội dung "${type}" chưa hỗ trợ ở Giai đoạn 3 (hiện hỗ trợ: pose)`,
      });
    }

    const pose = await this.poseRepository.findOne({ where: { id } });
    if (!pose) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy tư thế Yoga cần từ chối',
      });
    }

    const previousStatus = pose.reviewStatus;
    pose.reviewStatus = 'REJECTED';
    pose.reviewedBy = actorUserId;

    const saved = await this.poseRepository.save(pose);
    await this.writeAudit(actorUserId, 'CONTENT_REJECTED', 'yoga_poses', saved.id, {
      previousStatus,
      newStatus: saved.reviewStatus,
      reason: reason.trim(),
    });

    return {
      id: saved.id,
      type,
      reviewStatus: saved.reviewStatus,
      reason: reason.trim(),
    };
  }

  private validatePoseMediaList(items: PoseMediaInputDto[]) {
    return items.map((item, idx) => {
      if (item.mediaType === 'IMAGE') {
        if (!item.storageKey || item.storageKey.trim().length === 0) {
          throw new BadRequestException({
            code: 'VALIDATION_ERROR',
            message: 'Media loại IMAGE bắt buộc có storageKey',
          });
        }
        return {
          mediaType: 'IMAGE' as const,
          storageKey: item.storageKey.trim(),
          externalProvider: null,
          externalUrl: null,
          thumbnailKey: item.thumbnailKey?.trim() ?? null,
          sortOrder: item.sortOrder ?? idx,
        };
      }

      if (!item.externalProvider || !item.externalUrl) {
        throw new BadRequestException({
          code: 'VALIDATION_ERROR',
          message: 'Media loại VIDEO ở MVP bắt buộc có externalProvider (YOUTUBE/VIMEO) và externalUrl',
        });
      }

      const safeUrl = assertAllowedVideoEmbedUrl(
        item.externalProvider,
        item.externalUrl,
      );

      return {
        mediaType: 'VIDEO' as const,
        storageKey: null,
        externalProvider: item.externalProvider,
        externalUrl: safeUrl,
        thumbnailKey: item.thumbnailKey?.trim() ?? null,
        sortOrder: item.sortOrder ?? idx,
      };
    });
  }

  private async writeAudit(
    actorUserId: string,
    action: string,
    entityType: string,
    entityId: string,
    metadata: Record<string, unknown>,
  ) {
    await this.auditLogRepository.save(
      this.auditLogRepository.create({
        actorUserId,
        action,
        entityType,
        entityId,
        metadata,
      }),
    );
  }
}
