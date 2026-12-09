import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { MediaService } from '../media/media.service';
import { ListProgramsQueryDto, UpdateLessonProgressDto } from './dto/learning.dto';
import { LearningProgram } from './entities/learning-program.entity';
import { Lesson } from './entities/lesson.entity';
import { ProgramLesson } from './entities/program-lesson.entity';
import { SavedLesson, SavedProgram } from './entities/saved-learning.entity';
import { UserLessonProgress } from './entities/user-lesson-progress.entity';
import { UserProgramEnrollment } from './entities/user-program-enrollment.entity';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ProgramCursorPayload {
  publishedAt: string;
  id: string;
}

@Injectable()
export class LearningService {
  constructor(
    @InjectRepository(LearningProgram)
    private readonly programRepository: Repository<LearningProgram>,
    @InjectRepository(Lesson)
    private readonly lessonRepository: Repository<Lesson>,
    @InjectRepository(ProgramLesson)
    private readonly programLessonRepository: Repository<ProgramLesson>,
    @InjectRepository(UserProgramEnrollment)
    private readonly enrollmentRepository: Repository<UserProgramEnrollment>,
    @InjectRepository(UserLessonProgress)
    private readonly progressRepository: Repository<UserLessonProgress>,
    @InjectRepository(SavedProgram)
    private readonly savedProgramRepository: Repository<SavedProgram>,
    @InjectRepository(SavedLesson)
    private readonly savedLessonRepository: Repository<SavedLesson>,
    private readonly mediaService: MediaService,
  ) {}

  async listApprovedPrograms(query: ListProgramsQueryDto) {
    const limit = query.limit ?? 20;

    const qb = this.programRepository
      .createQueryBuilder('program')
      .leftJoinAndSelect('program.programLessons', 'pl')
      .leftJoinAndSelect('pl.lesson', 'lesson')
      .where('program.review_status = :approved', { approved: 'APPROVED' });

    if (query.q && query.q.trim().length > 0) {
      const term = `%${query.q.trim()}%`;
      qb.andWhere(
        '(program.title ILIKE :term OR program.summary ILIKE :term OR program.description ILIKE :term)',
        { term },
      );
    }

    if (query.difficulty) {
      qb.andWhere('program.difficulty_level = :difficulty', {
        difficulty: query.difficulty,
      });
    }

    if (query.goalType) {
      qb.andWhere('program.goal_type = :goalType', { goalType: query.goalType });
    }

    if (query.cursor) {
      const decoded = this.decodeCursor(query.cursor);
      qb.andWhere(
        '(program.published_at < :cursorDate OR (program.published_at = :cursorDate AND program.id < :cursorId))',
        {
          cursorDate: new Date(decoded.publishedAt),
          cursorId: decoded.id,
        },
      );
    }

    qb.orderBy('program.publishedAt', 'DESC')
      .addOrderBy('program.id', 'DESC')
      .take(limit + 1);

    const rows = await qb.getMany();
    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;

    const last = items[items.length - 1];
    const nextCursor =
      hasMore && last
        ? this.encodeCursor({
            publishedAt: (last.publishedAt ?? last.createdAt).toISOString(),
            id: last.id,
          })
        : null;

    return {
      items: items.map((p) => this.mapProgramSummary(p)),
      nextCursor,
      hasMore,
    };
  }

  async getApprovedProgramDetail(idOrSlug: string) {
    const where = UUID_REGEX.test(idOrSlug)
      ? { id: idOrSlug, reviewStatus: 'APPROVED' as const }
      : { slug: idOrSlug, reviewStatus: 'APPROVED' as const };

    const program = await this.programRepository.findOne({
      where,
      relations: {
        programLessons: { lesson: true },
      },
    });

    if (!program) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy chương trình học hoặc chương trình chưa được xuất bản',
      });
    }

    const lessons = [...(program.programLessons ?? [])]
      .filter((pl) => pl.lesson && pl.lesson.reviewStatus === 'APPROVED')
      .sort((a, b) => a.sequenceNo - b.sequenceNo)
      .map((pl) => ({
        id: pl.lesson.id,
        sequenceNo: pl.sequenceNo,
        isRequired: pl.isRequired,
        title: pl.lesson.title,
        summary: pl.lesson.summary,
        durationMinutes: pl.lesson.durationMinutes,
        difficultyLevel: pl.lesson.difficultyLevel,
        videoProvider: pl.lesson.videoProvider,
      }));

    return {
      ...this.mapProgramSummary(program),
      description: program.description,
      lessons,
    };
  }

  async getApprovedLessonDetail(lessonId: string) {
    const lesson = await this.lessonRepository.findOne({
      where: { id: lessonId, reviewStatus: 'APPROVED' },
      relations: {
        lessonPoses: { pose: true },
      },
    });

    if (!lesson) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy bài học hoặc bài học chưa được xuất bản',
      });
    }

    const poses = [...(lesson.lessonPoses ?? [])]
      .filter((lp) => lp.pose && lp.pose.reviewStatus === 'APPROVED')
      .sort((a, b) => a.sequenceNo - b.sequenceNo)
      .map((lp) => ({
        sequenceNo: lp.sequenceNo,
        holdSeconds: lp.holdSeconds,
        pose: {
          id: lp.pose.id,
          slug: lp.pose.slug,
          nameVi: lp.pose.nameVi,
          sanskritName: lp.pose.sanskritName,
          difficultyLevel: lp.pose.difficultyLevel,
          precautions: lp.pose.precautions,
          coverUrl: this.mediaService.resolvePublicUrl(lp.pose.coverStorageKey),
        },
      }));

    return {
      id: lesson.id,
      title: lesson.title,
      summary: lesson.summary,
      content: lesson.content,
      videoProvider: lesson.videoProvider,
      videoUrl:
        lesson.videoUrl ??
        this.mediaService.resolvePublicUrl(lesson.videoStorageKey),
      durationMinutes: lesson.durationMinutes,
      difficultyLevel: lesson.difficultyLevel,
      safetyNotice:
        'Khởi động kỹ trước khi tập và dừng lại ngay nếu cảm thấy đau nhói, chóng mặt hoặc khó thở.',
      poses,
    };
  }

  async enrollProgram(userId: string, programId: string) {
    const program = await this.programRepository.findOne({
      where: { id: programId },
    });

    if (!program) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy chương trình học',
      });
    }

    if (program.reviewStatus !== 'APPROVED') {
      throw new BadRequestException({
        code: 'CONTENT_NOT_APPROVED',
        message: 'Không thể tham gia chương trình chưa được phê duyệt',
      });
    }

    const existing = await this.enrollmentRepository.findOne({
      where: { userId, programId },
    });

    if (existing) {
      return existing;
    }

    return this.enrollmentRepository.save(
      this.enrollmentRepository.create({
        userId,
        programId,
        status: 'ACTIVE',
        startedAt: new Date(),
      }),
    );
  }

  async updateLessonProgress(
    userId: string,
    lessonId: string,
    dto: UpdateLessonProgressDto,
  ) {
    const lesson = await this.lessonRepository.findOne({
      where: { id: lessonId },
    });

    if (!lesson) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy bài học',
      });
    }

    if (lesson.reviewStatus !== 'APPROVED') {
      throw new BadRequestException({
        code: 'CONTENT_NOT_APPROVED',
        message: 'Bài học chưa được phê duyệt',
      });
    }

    // Business rule (02_SRS 2.5): User can only record progress for lessons in an enrolled approved program
    const programLinks = await this.programLessonRepository.find({
      where: { lessonId },
      relations: { program: true },
    });

    const approvedProgramIds = programLinks
      .filter((pl) => pl.program && pl.program.reviewStatus === 'APPROVED')
      .map((pl) => pl.programId);

    if (approvedProgramIds.length === 0) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'Bài học chưa thuộc chương trình hợp lệ nào',
      });
    }

    const userEnrollments = await this.enrollmentRepository.find({
      where: {
        userId,
        programId: In(approvedProgramIds),
      },
    });

    if (userEnrollments.length === 0) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'Vui lòng tham gia chương trình trước khi ghi nhận tiến độ bài học này',
      });
    }

    let progress = await this.progressRepository.findOne({
      where: { userId, lessonId },
    });

    const now = new Date();
    const computedPercent =
      dto.status === 'COMPLETED'
        ? 100
        : dto.status === 'NOT_STARTED'
          ? 0
          : (dto.progressPercent ?? progress?.progressPercent ?? 0);

    if (!progress) {
      progress = this.progressRepository.create({
        userId,
        lessonId,
        status: dto.status,
        progressPercent: computedPercent,
        lastPositionSeconds: dto.lastPositionSeconds ?? 0,
        startedAt: dto.status === 'NOT_STARTED' ? null : now,
        completedAt: dto.status === 'COMPLETED' ? now : null,
      });
    } else {
      progress.status = dto.status;
      progress.progressPercent = computedPercent;
      if (dto.lastPositionSeconds !== undefined) {
        progress.lastPositionSeconds = dto.lastPositionSeconds;
      }
      if (!progress.startedAt && dto.status !== 'NOT_STARTED') {
        progress.startedAt = now;
      }
      if (dto.status === 'COMPLETED') {
        progress.completedAt = progress.completedAt ?? now;
      } else {
        progress.completedAt = null;
      }
    }

    const savedProgress = await this.progressRepository.save(progress);

    // Check if any enrolled program containing this lesson is now completely finished
    if (dto.status === 'COMPLETED') {
      await this.syncCompletedEnrollments(userId, userEnrollments);
    }

    return savedProgress;
  }

  async getMyEnrollments(userId: string) {
    const enrollments = await this.enrollmentRepository.find({
      where: { userId },
      relations: {
        program: {
          programLessons: { lesson: true },
        },
      },
      order: { startedAt: 'DESC' },
    });

    const progresses = await this.progressRepository.find({
      where: { userId },
    });
    const progressByLessonId = new Map(progresses.map((p) => [p.lessonId, p]));

    return enrollments
      .filter((e) => e.program && e.program.reviewStatus === 'APPROVED')
      .map((enrollment) => {
        const orderedLessons = [...(enrollment.program.programLessons ?? [])]
          .filter((pl) => pl.lesson && pl.lesson.reviewStatus === 'APPROVED')
          .sort((a, b) => a.sequenceNo - b.sequenceNo);

        const totalLessons = orderedLessons.length;
        const completedLessons = orderedLessons.filter(
          (pl) => progressByLessonId.get(pl.lessonId)?.status === 'COMPLETED',
        ).length;

        const nextLessonLink =
          orderedLessons.find(
            (pl) => progressByLessonId.get(pl.lessonId)?.status !== 'COMPLETED',
          ) ?? orderedLessons[orderedLessons.length - 1];

        return {
          enrollmentId: enrollment.id,
          status: enrollment.status,
          startedAt: enrollment.startedAt,
          completedAt: enrollment.completedAt,
          completedLessons,
          totalLessons,
          completionPercent:
            totalLessons > 0
              ? Math.round((completedLessons / totalLessons) * 100)
              : 0,
          nextLesson: nextLessonLink
            ? {
                id: nextLessonLink.lesson.id,
                title: nextLessonLink.lesson.title,
                sequenceNo: nextLessonLink.sequenceNo,
                durationMinutes: nextLessonLink.lesson.durationMinutes,
              }
            : null,
          program: this.mapProgramSummary(enrollment.program),
        };
      });
  }

  async getMyLearningProgress(userId: string) {
    const items = await this.progressRepository.find({
      where: { userId },
      relations: { lesson: true },
      order: { updatedAt: 'DESC' },
    });

    const mapped = items
      .filter((p) => p.lesson && p.lesson.reviewStatus === 'APPROVED')
      .map((p) => ({
        id: p.id,
        lessonId: p.lessonId,
        lessonTitle: p.lesson.title,
        durationMinutes: p.lesson.durationMinutes,
        status: p.status,
        progressPercent: p.progressPercent,
        lastPositionSeconds: p.lastPositionSeconds,
        startedAt: p.startedAt,
        completedAt: p.completedAt,
        updatedAt: p.updatedAt,
      }));

    const resumeLesson =
      mapped.find((item) => item.status === 'IN_PROGRESS') ?? mapped[0] ?? null;

    return {
      resumeLesson,
      items: mapped,
    };
  }

  async saveProgram(userId: string, programId: string) {
    const program = await this.programRepository.findOne({ where: { id: programId } });
    if (!program) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Không tìm thấy chương trình' });
    }
    if (program.reviewStatus !== 'APPROVED') {
      throw new BadRequestException({
        code: 'CONTENT_NOT_APPROVED',
        message: 'Không thể lưu chương trình chưa được duyệt',
      });
    }
    const existing = await this.savedProgramRepository.findOne({
      where: { userId, programId },
    });
    if (!existing) {
      await this.savedProgramRepository.save(
        this.savedProgramRepository.create({ userId, programId }),
      );
    }
    return { saved: true, programId };
  }

  async unsaveProgram(userId: string, programId: string) {
    await this.savedProgramRepository.delete({ userId, programId });
    return { saved: false, programId };
  }

  async saveLesson(userId: string, lessonId: string) {
    const lesson = await this.lessonRepository.findOne({ where: { id: lessonId } });
    if (!lesson) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Không tìm thấy bài học' });
    }
    if (lesson.reviewStatus !== 'APPROVED') {
      throw new BadRequestException({
        code: 'CONTENT_NOT_APPROVED',
        message: 'Không thể lưu bài học chưa được duyệt',
      });
    }
    const existing = await this.savedLessonRepository.findOne({
      where: { userId, lessonId },
    });
    if (!existing) {
      await this.savedLessonRepository.save(
        this.savedLessonRepository.create({ userId, lessonId }),
      );
    }
    return { saved: true, lessonId };
  }

  async unsaveLesson(userId: string, lessonId: string) {
    await this.savedLessonRepository.delete({ userId, lessonId });
    return { saved: false, lessonId };
  }

  private async syncCompletedEnrollments(
    userId: string,
    enrollments: UserProgramEnrollment[],
  ): Promise<void> {
    const completedRows = await this.progressRepository.find({
      where: { userId, status: 'COMPLETED' },
    });
    const completedSet = new Set(completedRows.map((r) => r.lessonId));

    for (const enrollment of enrollments) {
      if (enrollment.status === 'COMPLETED') continue;

      const requiredLinks = await this.programLessonRepository.find({
        where: { programId: enrollment.programId, isRequired: true },
        relations: { lesson: true },
      });

      const approvedRequired = requiredLinks.filter(
        (pl) => pl.lesson && pl.lesson.reviewStatus === 'APPROVED',
      );

      if (
        approvedRequired.length > 0 &&
        approvedRequired.every((pl) => completedSet.has(pl.lessonId))
      ) {
        enrollment.status = 'COMPLETED';
        enrollment.completedAt = new Date();
        await this.enrollmentRepository.save(enrollment);
      }
    }
  }

  encodeCursor(payload: ProgramCursorPayload): string {
    return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  }

  decodeCursor(cursor: string): ProgramCursorPayload {
    try {
      const parsed = JSON.parse(
        Buffer.from(cursor, 'base64url').toString('utf8'),
      ) as Partial<ProgramCursorPayload>;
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

  private mapProgramSummary(program: LearningProgram) {
    const approvedLessonCount = (program.programLessons ?? []).filter(
      (pl) => pl.lesson && pl.lesson.reviewStatus === 'APPROVED',
    ).length;

    return {
      id: program.id,
      slug: program.slug,
      title: program.title,
      summary: program.summary,
      difficultyLevel: program.difficultyLevel,
      goalType: program.goalType,
      estimatedDays: program.estimatedDays,
      lessonCount: approvedLessonCount,
      coverUrl: this.mediaService.resolvePublicUrl(program.coverStorageKey),
      publishedAt: program.publishedAt,
    };
  }
}
