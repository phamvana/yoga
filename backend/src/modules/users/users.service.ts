import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Repository } from 'typeorm';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { UserSession } from '../auth/entities/user-session.entity';
import { UserProfile } from '../profiles/entities/user-profile.entity';
import { RegisterDeviceDto, UpdateProfileDto } from './dto/users.dto';
import { AuthProvider } from './entities/auth-provider.entity';
import { UserDevice } from './entities/user-device.entity';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(UserProfile)
    private readonly profileRepository: Repository<UserProfile>,
    @InjectRepository(UserDevice)
    private readonly deviceRepository: Repository<UserDevice>,
  ) {}

  async getMyProfile(userId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId, deletedAt: IsNull() },
      relations: { profile: true, userRoles: { role: true } },
    });

    if (!user) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy hồ sơ người dùng',
      });
    }

    const profile = user.profile ?? (await this.ensureProfileExists(user.id));

    return {
      id: user.id,
      email: user.email,
      username: user.username,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      countryCode: user.countryCode,
      language: user.language,
      timezone: user.timezone,
      roles: (user.userRoles ?? []).map((ur) => ur.role?.name).filter(Boolean),
      bio: profile.bio,
      city: profile.city,
      experienceLevel: profile.experienceLevel,
      goals: profile.goals,
      preferredStyles: profile.preferredStyles,
      privacySettings: profile.privacySettings,
      createdAt: user.createdAt,
      updatedAt: profile.updatedAt,
    };
  }

  async updateMyProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.userRepository.findOne({
      where: { id: userId, deletedAt: IsNull() },
      relations: { profile: true },
    });

    if (!user) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy người dùng',
      });
    }

    if (dto.username !== undefined) {
      const normalized = dto.username.trim().toLowerCase();
      const conflict = await this.userRepository
        .createQueryBuilder('u')
        .where('LOWER(u.username) = :username', { username: normalized })
        .andWhere('u.id <> :userId', { userId })
        .andWhere('u.deleted_at IS NULL')
        .getOne();

      if (conflict) {
        throw new ConflictException({
          code: 'CONFLICT',
          message: 'Username này đã được sử dụng',
        });
      }
      user.username = dto.username.trim();
    }

    if (dto.displayName !== undefined) {
      user.displayName = dto.displayName.trim();
    }
    if (dto.avatarUrl !== undefined) {
      user.avatarUrl = dto.avatarUrl;
    }
    if (dto.countryCode !== undefined) {
      user.countryCode = dto.countryCode;
    }
    if (dto.timezone !== undefined) {
      user.timezone = dto.timezone;
    }

    const profile = user.profile ?? (await this.ensureProfileExists(user.id));

    if (dto.bio !== undefined) {
      profile.bio = dto.bio.trim();
    }
    if (dto.city !== undefined) {
      profile.city = dto.city.trim();
    }
    if (dto.countryCode !== undefined) {
      profile.countryCode = dto.countryCode;
    }
    if (dto.experienceLevel !== undefined) {
      profile.experienceLevel = dto.experienceLevel;
    }
    if (dto.goals !== undefined) {
      profile.goals = dto.goals;
    }
    if (dto.preferredStyles !== undefined) {
      profile.preferredStyles = dto.preferredStyles;
    }
    if (dto.privacySettings !== undefined) {
      profile.privacySettings = {
        ...profile.privacySettings,
        ...dto.privacySettings,
      };
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.save(User, user);
      await manager.save(UserProfile, profile);
    });

    return this.getMyProfile(userId);
  }

  async getPublicProfile(targetUserId: string, requesterUserId: string) {
    const user = await this.userRepository.findOne({
      where: { id: targetUserId, status: 'ACTIVE', deletedAt: IsNull() },
      relations: { profile: true, userRoles: { role: true } },
    });

    if (!user) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy người dùng',
      });
    }

    const visibility = user.profile?.privacySettings?.profileVisibility ?? 'PUBLIC';
    if (visibility === 'PRIVATE' && requesterUserId !== targetUserId) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'Hồ sơ này đang ở chế độ riêng tư',
      });
    }

    // Never return email, privacy settings, or sensitive account info on public endpoint
    return {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      bio: user.profile?.bio ?? null,
      city: user.profile?.city ?? null,
      countryCode: user.countryCode,
      experienceLevel: user.profile?.experienceLevel ?? 'BEGINNER',
      goals: user.profile?.goals ?? [],
      preferredStyles: user.profile?.preferredStyles ?? [],
      roles: (user.userRoles ?? []).map((ur) => ur.role?.name).filter(Boolean),
    };
  }

  async registerDevice(userId: string, dto: RegisterDeviceDto) {
    const existing = await this.deviceRepository.findOne({
      where: { pushToken: dto.pushToken },
    });

    if (existing) {
      existing.userId = userId;
      existing.platform = dto.platform;
      existing.deviceName = dto.deviceName ?? existing.deviceName;
      existing.lastSeenAt = new Date();
      return this.deviceRepository.save(existing);
    }

    const device = this.deviceRepository.create({
      userId,
      platform: dto.platform,
      pushToken: dto.pushToken,
      deviceName: dto.deviceName ?? null,
      lastSeenAt: new Date(),
    });
    return this.deviceRepository.save(device);
  }

  async removeDevice(userId: string, deviceId: string): Promise<void> {
    const device = await this.deviceRepository.findOne({
      where: { id: deviceId, userId },
    });

    if (!device) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy thiết bị',
      });
    }

    await this.deviceRepository.remove(device);
  }

  async requestAccountDeletion(userId: string, reason?: string): Promise<void> {
    const now = new Date();

    await this.dataSource.transaction(async (manager) => {
      const user = await manager.findOne(User, {
        where: { id: userId, deletedAt: IsNull() },
      });

      if (!user) {
        throw new NotFoundException({
          code: 'NOT_FOUND',
          message: 'Không tìm thấy tài khoản',
        });
      }

      // 1. Revoke all active sessions immediately
      await manager.update(
        UserSession,
        { userId, revokedAt: IsNull() },
        { revokedAt: now },
      );

      // 2. Remove push notification tokens
      await manager.delete(UserDevice, { userId });

      // 3. Unlink OAuth providers so deleted account cannot be re-entered
      await manager.delete(AuthProvider, { userId });

      // 4. Anonymize personal data and mark pending deletion
      user.status = 'PENDING_DELETION';
      user.deletedAt = now;
      user.email = null;
      user.username = null;
      user.avatarUrl = null;
      user.displayName = 'Người dùng đã xóa';
      await manager.save(User, user);

      await manager.update(
        UserProfile,
        { userId },
        {
          bio: null,
          city: null,
          goals: [],
          preferredStyles: [],
          privacySettings: {
            profileVisibility: 'PRIVATE',
            practiceLogVisibility: 'PRIVATE',
          },
        },
      );

      // 5. Write audit log
      await manager.save(
        manager.create(AuditLog, {
          actorUserId: userId,
          action: 'ACCOUNT_DELETION_REQUESTED',
          entityType: 'users',
          entityId: userId,
          metadata: { reason: reason ?? null },
        }),
      );
    });
  }

  private async ensureProfileExists(userId: string): Promise<UserProfile> {
    return this.profileRepository.save(
      this.profileRepository.create({
        userId,
        countryCode: 'VN',
        experienceLevel: 'BEGINNER',
        goals: [],
        preferredStyles: [],
        privacySettings: {
          profileVisibility: 'PUBLIC',
          practiceLogVisibility: 'PRIVATE',
        },
      }),
    );
  }
}
