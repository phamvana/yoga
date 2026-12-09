import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, IsNull, Repository } from 'typeorm';
import { RoleName } from '../../common/enums/role.enum';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { UserSession } from '../auth/entities/user-session.entity';
import { Comment } from '../community/entities/comment.entity';
import { Post } from '../community/entities/post.entity';
import { Report, ReportStatus } from '../community/entities/report.entity';
import { Role } from '../users/entities/role.entity';
import { UserRole } from '../users/entities/user-role.entity';
import { User } from '../users/entities/user.entity';
import { ReviewReportDto, UpdateUserStatusDto } from './dto/admin-moderation.dto';

@Injectable()
export class AdminModerationService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Report)
    private readonly reportRepository: Repository<Report>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
  ) {}

  async listReports(status?: ReportStatus) {
    return this.reportRepository.find({
      where: status ? { status } : {},
      order: { createdAt: 'DESC' },
      take: 100,
    });
  }

  async reviewReport(
    actorUserId: string,
    reportId: string,
    dto: ReviewReportDto,
  ) {
    const report = await this.reportRepository.findOne({ where: { id: reportId } });
    if (!report) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy báo cáo vi phạm',
      });
    }

    const action = dto.action ?? 'NONE';

    return this.dataSource.transaction(async (manager) => {
      if (action === 'HIDE_POST' && report.targetType === 'POST') {
        await manager.update(Post, { id: report.targetId }, { status: 'HIDDEN' });
      } else if (action === 'HIDE_COMMENT' && report.targetType === 'COMMENT') {
        await manager.update(Comment, { id: report.targetId }, { status: 'HIDDEN' });
      } else if (action === 'SUSPEND_USER' && report.targetType === 'USER') {
        await manager.update(User, { id: report.targetId }, { status: 'SUSPENDED' });
        await manager.update(
          UserSession,
          { userId: report.targetId, revokedAt: IsNull() },
          { revokedAt: new Date() },
        );
      }

      report.status = dto.status;
      report.reviewedBy = actorUserId;
      report.reviewedAt = new Date();
      const saved = await manager.save(Report, report);

      await manager.save(
        manager.create(AuditLog, {
          actorUserId,
          action: 'REPORT_REVIEWED',
          entityType: 'reports',
          entityId: saved.id,
          metadata: {
            targetType: report.targetType,
            targetId: report.targetId,
            status: dto.status,
            moderationAction: action,
            note: dto.note ?? null,
          },
        }),
      );

      return saved;
    });
  }

  async updateUserStatus(
    actorUserId: string,
    targetUserId: string,
    dto: UpdateUserStatusDto,
  ) {
    if (actorUserId === targetUserId && dto.status === 'SUSPENDED') {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Không thể tự tạm khóa tài khoản của chính mình',
      });
    }

    const user = await this.userRepository.findOne({
      where: { id: targetUserId, deletedAt: IsNull() },
    });
    if (!user) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy người dùng',
      });
    }

    const previousStatus = user.status;
    await this.dataSource.transaction(async (manager) => {
      user.status = dto.status;
      await manager.save(User, user);

      if (dto.status === 'SUSPENDED') {
        await manager.update(
          UserSession,
          { userId: targetUserId, revokedAt: IsNull() },
          { revokedAt: new Date() },
        );
      }

      await manager.save(
        manager.create(AuditLog, {
          actorUserId,
          action: 'USER_STATUS_UPDATED',
          entityType: 'users',
          entityId: targetUserId,
          metadata: {
            previousStatus,
            newStatus: dto.status,
            reason: dto.reason ?? null,
          },
        }),
      );
    });

    return { id: user.id, status: user.status };
  }

  async setUserRoles(
    actorUserId: string,
    targetUserId: string,
    roleNames: RoleName[],
  ) {
    const user = await this.userRepository.findOne({
      where: { id: targetUserId, deletedAt: IsNull() },
    });
    if (!user) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy người dùng',
      });
    }

    const uniqueNames = [...new Set(roleNames)];
    const roleEntities = await this.roleRepository.find({
      where: { name: In(uniqueNames) },
    });

    if (roleEntities.length !== uniqueNames.length) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Danh sách vai trò chứa giá trị chưa được khởi tạo trong hệ thống',
      });
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.delete(UserRole, { userId: targetUserId });
      await manager.save(
        roleEntities.map((role) =>
          manager.create(UserRole, {
            userId: targetUserId,
            roleId: role.id,
            assignedBy: actorUserId,
          }),
        ),
      );

      await manager.save(
        manager.create(AuditLog, {
          actorUserId,
          action: 'USER_ROLES_UPDATED',
          entityType: 'users',
          entityId: targetUserId,
          metadata: { roles: uniqueNames },
        }),
      );
    });

    return { id: targetUserId, roles: uniqueNames };
  }
}
