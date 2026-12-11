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
import { LearningProgram } from '../learning/entities/learning-program.entity';
import { LessonPose } from '../learning/entities/lesson-pose.entity';
import { Lesson } from '../learning/entities/lesson.entity';
import { ProgramLesson } from '../learning/entities/program-lesson.entity';
import {
  CreateLessonDto,
  CreateProgramDto,
  UpdateLessonDto,
  UpdateProgramDto,
} from './dto/admin-learning.dto';

@Injectable()
export class AdminLearningService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(LearningProgram)
    private readonly programRepository: Repository<LearningProgram>,
    @InjectRepository(Lesson)
    private readonly lessonRepository: Repository<Lesson>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
  ) {}

  async listPrograms(reviewStatus?: string) {
    const where = reviewStatus ? { reviewStatus: reviewStatus as any } : {};
    const programs = await this.programRepository.find({
      where,
      relations: { programLessons: { lesson: true } },
      order: { createdAt: 'DESC' },
    });

    return programs.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      summary: p.summary,
      description: p.description,
      difficultyLevel: p.difficultyLevel,
      goalType: p.goalType,
      estimatedDays: p.estimatedDays,
      reviewStatus: p.reviewStatus,
      publishedAt: p.publishedAt,
      createdAt: p.createdAt,
      lessons: (p.programLessons ?? [])
        .slice()
        .sort((a, b) => a.sequenceNo - b.sequenceNo)
        .map((pl) => ({
          lessonId: pl.lessonId,
          sequenceNo: pl.sequenceNo,
          isRequired: pl.isRequired,
          title: pl.lesson?.title ?? '',
          reviewStatus: pl.lesson?.reviewStatus ?? null,
          durationMinutes: pl.lesson?.durationMinutes ?? null,
        })),
    }));
  }

  async deleteProgram(actorUserId: string, id: string) {
    const program = await this.programRepository.findOne({ where: { id } });
    if (!program) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy chương trình học',
      });
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.delete(ProgramLesson, { programId: program.id });
      await manager.delete(LearningProgram, { id: program.id });
      await manager.save(
        manager.create(AuditLog, {
          actorUserId,
          action: 'LEARNING_PROGRAM_DELETED',
          entityType: 'learning_programs',
          entityId: program.id,
          metadata: { slug: program.slug, title: program.title },
        }),
      );
    });

    return { id: program.id, deleted: true };
  }

  async listLessons(reviewStatus?: string) {
    const where = reviewStatus ? { reviewStatus: reviewStatus as any } : {};
    const lessons = await this.lessonRepository.find({
      where,
      relations: {
        lessonPoses: { pose: true },
        programLessons: { program: true },
      },
      order: { createdAt: 'DESC' },
    });

    return lessons.map((l) => ({
      id: l.id,
      title: l.title,
      summary: l.summary,
      content: l.content,
      videoProvider: l.videoProvider,
      videoUrl: l.videoUrl,
      durationMinutes: l.durationMinutes,
      difficultyLevel: l.difficultyLevel,
      reviewStatus: l.reviewStatus,
      createdAt: l.createdAt,
      updatedAt: l.updatedAt,
      poses: (l.lessonPoses ?? [])
        .slice()
        .sort((a, b) => a.sequenceNo - b.sequenceNo)
        .map((lp) => ({
          poseId: lp.poseId,
          sequenceNo: lp.sequenceNo,
          holdSeconds: lp.holdSeconds,
          poseNameVi: lp.pose?.nameVi ?? '',
          poseSlug: lp.pose?.slug ?? '',
        })),
      programs: (l.programLessons ?? []).map((pl) => ({
        programId: pl.programId,
        programTitle: pl.program?.title ?? '',
        sequenceNo: pl.sequenceNo,
      })),
    }));
  }

  async deleteLesson(actorUserId: string, id: string) {
    const lesson = await this.lessonRepository.findOne({ where: { id } });
    if (!lesson) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy bài học',
      });
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.delete(ProgramLesson, { lessonId: lesson.id });
      await manager.delete(LessonPose, { lessonId: lesson.id });
      await manager.delete(Lesson, { id: lesson.id });
      await manager.save(
        manager.create(AuditLog, {
          actorUserId,
          action: 'LEARNING_LESSON_DELETED',
          entityType: 'lessons',
          entityId: lesson.id,
          metadata: { title: lesson.title },
        }),
      );
    });

    return { id: lesson.id, deleted: true };
  }

  async createProgram(actorUserId: string, dto: CreateProgramDto) {
    const existing = await this.programRepository.findOne({
      where: { slug: dto.slug },
    });
    if (existing) {
      throw new ConflictException({
        code: 'CONFLICT',
        message: 'Slug chương trình đã tồn tại',
      });
    }

    const saved = await this.dataSource.transaction(async (manager) => {
      const program = await manager.save(
        manager.create(LearningProgram, {
          title: dto.title.trim(),
          slug: dto.slug.trim(),
          summary: dto.summary.trim(),
          description: dto.description.trim(),
          difficultyLevel: dto.difficultyLevel,
          goalType: dto.goalType.trim(),
          estimatedDays: dto.estimatedDays,
          coverStorageKey: dto.coverStorageKey ?? null,
          reviewStatus: dto.initialStatus ?? 'PENDING',
          createdBy: actorUserId,
        }),
      );

      if (dto.lessons && dto.lessons.length > 0) {
        await manager.save(
          dto.lessons.map((l) =>
            manager.create(ProgramLesson, {
              programId: program.id,
              lessonId: l.lessonId,
              sequenceNo: l.sequenceNo,
              isRequired: l.isRequired ?? true,
            }),
          ),
        );
      }

      await manager.save(
        manager.create(AuditLog, {
          actorUserId,
          action: 'LEARNING_PROGRAM_CREATED',
          entityType: 'learning_programs',
          entityId: program.id,
          metadata: { slug: program.slug, reviewStatus: program.reviewStatus },
        }),
      );

      return program;
    });

    return this.programRepository.findOne({
      where: { id: saved.id },
      relations: { programLessons: { lesson: true } },
    });
  }

  async updateProgram(actorUserId: string, id: string, dto: UpdateProgramDto) {
    const program = await this.programRepository.findOne({ where: { id } });
    if (!program) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy chương trình học',
      });
    }

    await this.dataSource.transaction(async (manager) => {
      if (dto.title !== undefined) program.title = dto.title.trim();
      if (dto.summary !== undefined) program.summary = dto.summary.trim();
      if (dto.description !== undefined) program.description = dto.description.trim();
      if (dto.difficultyLevel !== undefined) program.difficultyLevel = dto.difficultyLevel;
      if (dto.goalType !== undefined) program.goalType = dto.goalType.trim();
      if (dto.estimatedDays !== undefined) program.estimatedDays = dto.estimatedDays;
      if (dto.coverStorageKey !== undefined) program.coverStorageKey = dto.coverStorageKey;

      await manager.save(LearningProgram, program);

      if (dto.lessons !== undefined) {
        await manager.delete(ProgramLesson, { programId: program.id });
        if (dto.lessons.length > 0) {
          await manager.save(
            dto.lessons.map((l) =>
              manager.create(ProgramLesson, {
                programId: program.id,
                lessonId: l.lessonId,
                sequenceNo: l.sequenceNo,
                isRequired: l.isRequired ?? true,
              }),
            ),
          );
        }
      }

      await manager.save(
        manager.create(AuditLog, {
          actorUserId,
          action: 'LEARNING_PROGRAM_UPDATED',
          entityType: 'learning_programs',
          entityId: program.id,
          metadata: { reviewStatus: program.reviewStatus },
        }),
      );
    });

    return this.programRepository.findOne({
      where: { id: program.id },
      relations: { programLessons: { lesson: true } },
    });
  }

  async createLesson(actorUserId: string, dto: CreateLessonDto) {
    let safeVideoUrl: string | null = null;
    if (dto.videoUrl) {
      if (!dto.videoProvider) {
        throw new BadRequestException({
          code: 'VALIDATION_ERROR',
          message: 'Cần khai báo videoProvider (YOUTUBE hoặc VIMEO) khi đính kèm videoUrl',
        });
      }
      safeVideoUrl = assertAllowedVideoEmbedUrl(dto.videoProvider, dto.videoUrl);
    }

    const saved = await this.dataSource.transaction(async (manager) => {
      const lesson = await manager.save(
        manager.create(Lesson, {
          title: dto.title.trim(),
          summary: dto.summary?.trim() ?? null,
          content: dto.content.trim(),
          videoProvider: dto.videoProvider ?? null,
          videoUrl: safeVideoUrl,
          durationMinutes: dto.durationMinutes,
          difficultyLevel: dto.difficultyLevel,
          reviewStatus: dto.initialStatus ?? 'PENDING',
          createdBy: actorUserId,
        }),
      );

      if (dto.poses && dto.poses.length > 0) {
        await manager.save(
          dto.poses.map((p) =>
            manager.create(LessonPose, {
              lessonId: lesson.id,
              poseId: p.poseId,
              sequenceNo: p.sequenceNo,
              holdSeconds: p.holdSeconds ?? null,
            }),
          ),
        );
      }

      if (dto.programId) {
        const program = await manager.findOne(LearningProgram, {
          where: { id: dto.programId },
        });
        if (program) {
          const existingLinks = await manager.find(ProgramLesson, {
            where: { programId: program.id },
          });
          const nextSeq =
            dto.sequenceNo ??
            (existingLinks.reduce((max, item) => Math.max(max, item.sequenceNo), 0) + 1);
          await manager.save(
            manager.create(ProgramLesson, {
              programId: program.id,
              lessonId: lesson.id,
              sequenceNo: nextSeq,
              isRequired: true,
            }),
          );
        }
      }

      await manager.save(
        manager.create(AuditLog, {
          actorUserId,
          action: 'LEARNING_LESSON_CREATED',
          entityType: 'lessons',
          entityId: lesson.id,
          metadata: { reviewStatus: lesson.reviewStatus },
        }),
      );

      return lesson;
    });

    return this.lessonRepository.findOne({
      where: { id: saved.id },
      relations: { lessonPoses: { pose: true } },
    });
  }

  async updateLesson(actorUserId: string, id: string, dto: UpdateLessonDto) {
    const lesson = await this.lessonRepository.findOne({ where: { id } });
    if (!lesson) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy bài học',
      });
    }

    let safeVideoUrl = lesson.videoUrl;
    const provider = dto.videoProvider !== undefined ? dto.videoProvider : lesson.videoProvider;

    if (dto.videoUrl !== undefined) {
      if (dto.videoUrl === null) {
        safeVideoUrl = null;
      } else {
        if (!provider || provider === 'STORAGE') {
          throw new BadRequestException({
            code: 'VALIDATION_ERROR',
            message: 'Cần videoProvider là YOUTUBE hoặc VIMEO cho videoUrl nhúng',
          });
        }
        safeVideoUrl = assertAllowedVideoEmbedUrl(provider, dto.videoUrl);
      }
    }

    await this.dataSource.transaction(async (manager) => {
      if (dto.title !== undefined) lesson.title = dto.title.trim();
      if (dto.summary !== undefined) lesson.summary = dto.summary ? dto.summary.trim() : null;
      if (dto.content !== undefined) lesson.content = dto.content.trim();
      if (dto.videoProvider !== undefined) lesson.videoProvider = dto.videoProvider;
      lesson.videoUrl = safeVideoUrl;
      if (dto.durationMinutes !== undefined) lesson.durationMinutes = dto.durationMinutes;
      if (dto.difficultyLevel !== undefined) lesson.difficultyLevel = dto.difficultyLevel;

      await manager.save(Lesson, lesson);

      if (dto.poses !== undefined) {
        await manager.delete(LessonPose, { lessonId: lesson.id });
        if (dto.poses.length > 0) {
          await manager.save(
            dto.poses.map((p) =>
              manager.create(LessonPose, {
                lessonId: lesson.id,
                poseId: p.poseId,
                sequenceNo: p.sequenceNo,
                holdSeconds: p.holdSeconds ?? null,
              }),
            ),
          );
        }
      }

      if (dto.programId !== undefined) {
        await manager.delete(ProgramLesson, { lessonId: lesson.id });
        if (dto.programId) {
          const program = await manager.findOne(LearningProgram, {
            where: { id: dto.programId },
          });
          if (program) {
            const existingLinks = await manager.find(ProgramLesson, {
              where: { programId: program.id },
            });
            const nextSeq =
              existingLinks.reduce((max, item) => Math.max(max, item.sequenceNo), 0) + 1;
            await manager.save(
              manager.create(ProgramLesson, {
                programId: program.id,
                lessonId: lesson.id,
                sequenceNo: nextSeq,
                isRequired: true,
              }),
            );
          }
        }
      }

      await manager.save(
        manager.create(AuditLog, {
          actorUserId,
          action: 'LEARNING_LESSON_UPDATED',
          entityType: 'lessons',
          entityId: lesson.id,
          metadata: { reviewStatus: lesson.reviewStatus },
        }),
      );
    });

    return this.lessonRepository.findOne({
      where: { id: lesson.id },
      relations: { lessonPoses: { pose: true } },
    });
  }

  async approveProgram(actorUserId: string, id: string) {
    const program = await this.programRepository.findOne({ where: { id } });
    if (!program) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Không tìm thấy chương trình' });
    }
    const previousStatus = program.reviewStatus;
    program.reviewStatus = 'APPROVED';
    program.reviewedBy = actorUserId;
    program.publishedAt = program.publishedAt ?? new Date();
    const saved = await this.programRepository.save(program);

    await this.auditLogRepository.save(
      this.auditLogRepository.create({
        actorUserId,
        action: 'CONTENT_APPROVED',
        entityType: 'learning_programs',
        entityId: saved.id,
        metadata: { previousStatus, newStatus: saved.reviewStatus },
      }),
    );

    return { id: saved.id, type: 'program', reviewStatus: saved.reviewStatus, publishedAt: saved.publishedAt };
  }

  async rejectProgram(actorUserId: string, id: string, reason: string) {
    const program = await this.programRepository.findOne({ where: { id } });
    if (!program) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Không tìm thấy chương trình' });
    }
    const previousStatus = program.reviewStatus;
    program.reviewStatus = 'REJECTED';
    program.reviewedBy = actorUserId;
    const saved = await this.programRepository.save(program);

    await this.auditLogRepository.save(
      this.auditLogRepository.create({
        actorUserId,
        action: 'CONTENT_REJECTED',
        entityType: 'learning_programs',
        entityId: saved.id,
        metadata: { previousStatus, newStatus: saved.reviewStatus, reason: reason.trim() },
      }),
    );

    return { id: saved.id, type: 'program', reviewStatus: saved.reviewStatus, reason: reason.trim() };
  }

  async approveLesson(actorUserId: string, id: string) {
    const lesson = await this.lessonRepository.findOne({ where: { id } });
    if (!lesson) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Không tìm thấy bài học' });
    }
    const previousStatus = lesson.reviewStatus;
    lesson.reviewStatus = 'APPROVED';
    const saved = await this.lessonRepository.save(lesson);

    await this.auditLogRepository.save(
      this.auditLogRepository.create({
        actorUserId,
        action: 'CONTENT_APPROVED',
        entityType: 'lessons',
        entityId: saved.id,
        metadata: { previousStatus, newStatus: saved.reviewStatus },
      }),
    );

    return { id: saved.id, type: 'lesson', reviewStatus: saved.reviewStatus };
  }

  async rejectLesson(actorUserId: string, id: string, reason: string) {
    const lesson = await this.lessonRepository.findOne({ where: { id } });
    if (!lesson) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Không tìm thấy bài học' });
    }
    const previousStatus = lesson.reviewStatus;
    lesson.reviewStatus = 'REJECTED';
    const saved = await this.lessonRepository.save(lesson);

    await this.auditLogRepository.save(
      this.auditLogRepository.create({
        actorUserId,
        action: 'CONTENT_REJECTED',
        entityType: 'lessons',
        entityId: saved.id,
        metadata: { previousStatus, newStatus: saved.reviewStatus, reason: reason.trim() },
      }),
    );

    return { id: saved.id, type: 'lesson', reviewStatus: saved.reviewStatus, reason: reason.trim() };
  }
}
