import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  CreatePracticeLogDto,
  ListPracticeLogsQueryDto,
  PracticeLogSummaryQueryDto,
  UpdatePracticeLogDto,
} from './dto/practice-logs.dto';
import { PracticeLog } from './entities/practice-log.entity';

@Injectable()
export class PracticeLogsService {
  constructor(
    @InjectRepository(PracticeLog)
    private readonly logRepository: Repository<PracticeLog>,
  ) {}

  async create(userId: string, dto: CreatePracticeLogDto) {
    const log = this.logRepository.create({
      userId,
      practiceDate: dto.practiceDate,
      startedAt: dto.startedAt ? new Date(dto.startedAt) : null,
      durationMinutes: dto.durationMinutes,
      styleId: dto.styleId ?? null,
      programId: dto.programId ?? null,
      notes: dto.notes?.trim() ?? null,
      // Strict default PRIVATE (02_SRS FR-05 & 2.5)
      visibility: dto.visibility ?? 'PRIVATE',
    });

    const saved = await this.logRepository.save(log);
    return this.getMyLogDetail(userId, saved.id);
  }

  async listMyLogs(userId: string, query: ListPracticeLogsQueryDto) {
    const limit = query.limit ?? 20;

    const qb = this.logRepository
      .createQueryBuilder('log')
      .leftJoinAndSelect('log.style', 'style')
      .leftJoinAndSelect('log.program', 'program')
      .where('log.user_id = :userId', { userId });

    if (query.from) {
      qb.andWhere('log.practice_date >= :from', { from: query.from });
    }
    if (query.to) {
      qb.andWhere('log.practice_date <= :to', { to: query.to });
    }

    qb.orderBy('log.practiceDate', 'DESC')
      .addOrderBy('log.createdAt', 'DESC')
      .take(limit);

    const items = await qb.getMany();
    return {
      items: items.map((l) => this.mapLog(l)),
      totalReturned: items.length,
    };
  }

  async getMyLogDetail(userId: string, logId: string) {
    const log = await this.logRepository.findOne({
      where: { id: logId, userId },
      relations: { style: true, program: true },
    });

    if (!log) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy nhật ký luyện tập',
      });
    }

    return this.mapLog(log);
  }

  async updateMyLog(userId: string, logId: string, dto: UpdatePracticeLogDto) {
    const log = await this.logRepository.findOne({
      where: { id: logId, userId },
    });

    if (!log) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy nhật ký luyện tập',
      });
    }

    if (dto.practiceDate !== undefined) log.practiceDate = dto.practiceDate;
    if (dto.durationMinutes !== undefined) log.durationMinutes = dto.durationMinutes;
    if (dto.styleId !== undefined) log.styleId = dto.styleId;
    if (dto.programId !== undefined) log.programId = dto.programId;
    if (dto.notes !== undefined) log.notes = dto.notes ? dto.notes.trim() : null;
    if (dto.visibility !== undefined) log.visibility = dto.visibility;

    await this.logRepository.save(log);
    return this.getMyLogDetail(userId, log.id);
  }

  async deleteMyLog(userId: string, logId: string) {
    const log = await this.logRepository.findOne({
      where: { id: logId, userId },
    });

    if (!log) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy nhật ký luyện tập',
      });
    }

    await this.logRepository.remove(log);
    return { deleted: true, id: logId };
  }

  async getMySummary(userId: string, query: PracticeLogSummaryQueryDto) {
    const qb = this.logRepository
      .createQueryBuilder('log')
      .leftJoinAndSelect('log.style', 'style')
      .where('log.user_id = :userId', { userId });

    if (query.from) {
      qb.andWhere('log.practice_date >= :from', { from: query.from });
    }
    if (query.to) {
      qb.andWhere('log.practice_date <= :to', { to: query.to });
    }

    const logs = await qb.getMany();

    const totalSessions = logs.length;
    const totalMinutes = logs.reduce((acc, item) => acc + item.durationMinutes, 0);

    // Current week (last 7 calendar days inclusive)
    const weekAgo = new Date();
    weekAgo.setUTCDate(weekAgo.getUTCDate() - 6);
    const weekAgoStr = weekAgo.toISOString().slice(0, 10);

    const weekLogs = logs.filter((l) => l.practiceDate >= weekAgoStr);
    const currentWeekSessions = weekLogs.length;
    const currentWeekMinutes = weekLogs.reduce(
      (acc, item) => acc + item.durationMinutes,
      0,
    );

    const byStyleMap = new Map<
      string,
      { styleId: string | null; styleName: string; sessions: number; minutes: number }
    >();

    for (const log of logs) {
      const key = log.styleId ?? 'unspecified';
      const existing = byStyleMap.get(key) ?? {
        styleId: log.styleId,
        styleName: log.style?.nameVi ?? 'Tự tập',
        sessions: 0,
        minutes: 0,
      };
      existing.sessions += 1;
      existing.minutes += log.durationMinutes;
      byStyleMap.set(key, existing);
    }

    return {
      totalSessions,
      totalMinutes,
      currentWeekSessions,
      currentWeekMinutes,
      byStyle: [...byStyleMap.values()],
    };
  }

  private mapLog(log: PracticeLog) {
    return {
      id: log.id,
      practiceDate: log.practiceDate,
      startedAt: log.startedAt,
      durationMinutes: log.durationMinutes,
      notes: log.notes,
      visibility: log.visibility,
      style: log.style
        ? { id: log.style.id, slug: log.style.slug, nameVi: log.style.nameVi }
        : null,
      program: log.program
        ? { id: log.program.id, slug: log.program.slug, title: log.program.title }
        : null,
      createdAt: log.createdAt,
      updatedAt: log.updatedAt,
    };
  }
}
