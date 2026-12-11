import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { DataSource, IsNull, MoreThan, Repository } from 'typeorm';
import { RoleName } from '../../common/enums/role.enum';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { UserProfile } from '../profiles/entities/user-profile.entity';
import { AuthProvider } from '../users/entities/auth-provider.entity';
import { Role } from '../users/entities/role.entity';
import { UserRole } from '../users/entities/user-role.entity';
import { User } from '../users/entities/user.entity';
import { UserSession } from './entities/user-session.entity';
import { OAuthVerifierService, VerifiedOAuthIdentity } from './oauth-verifier.service';

export interface SessionClientMeta {
  deviceName?: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface AuthTokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
  user: {
    id: string;
    email: string | null;
    displayName: string;
    avatarUrl: string | null;
    roles: RoleName[];
    isNewUser: boolean;
  };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly oauthVerifier: OAuthVerifierService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(AuthProvider)
    private readonly authProviderRepository: Repository<AuthProvider>,
    @InjectRepository(UserSession)
    private readonly sessionRepository: Repository<UserSession>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
  ) {}

  async loginWithGoogle(idToken: string, meta: SessionClientMeta): Promise<AuthTokenResponse> {
    const identity = await this.oauthVerifier.verifyGoogleIdToken(idToken);
    return this.authenticateVerifiedIdentity(identity, meta);
  }

  async loginWithFacebook(
    accessToken: string,
    meta: SessionClientMeta,
  ): Promise<AuthTokenResponse> {
    const identity = await this.oauthVerifier.verifyFacebookAccessToken(accessToken);
    return this.authenticateVerifiedIdentity(identity, meta);
  }

  async loginDevAccount(
    displayName: string | undefined,
    role: 'USER' | 'TEACHER' | 'STUDIO_OWNER' | 'ADMIN',
    meta: SessionClientMeta,
  ): Promise<AuthTokenResponse> {
    const nodeEnv = this.configService.get<string>('NODE_ENV');
    const enableDevAuth = this.configService.get<string>('ENABLE_DEV_AUTH');

    if (nodeEnv !== 'development' || enableDevAuth !== 'true') {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'Chế độ đăng nhập thử nghiệm chỉ khả dụng trong môi trường development',
      });
    }

    const presets: Record<
      'USER' | 'TEACHER' | 'STUDIO_OWNER' | 'ADMIN',
      {
        providerUserId: string;
        email: string;
        defaultName: string;
        roles: RoleName[];
      }
    > = {
      USER: {
        providerUserId: 'local-dev-android-tester',
        email: 'dev.tester@yogacommunity.local',
        defaultName: 'Anh Á (Học viên)',
        roles: [RoleName.USER],
      },
      TEACHER: {
        providerUserId: 'local-dev-teacher',
        email: 'dev.teacher@yogacommunity.local',
        defaultName: 'Anh Á (Giáo viên Yoga)',
        roles: [RoleName.USER, RoleName.TEACHER],
      },
      STUDIO_OWNER: {
        providerUserId: 'local-dev-studio-owner',
        email: 'dev.studio@yogacommunity.local',
        defaultName: 'Anh Á (Chủ phòng tập)',
        roles: [RoleName.USER, RoleName.STUDIO_OWNER],
      },
      ADMIN: {
        providerUserId: 'local-dev-admin',
        email: 'dev.admin@yogacommunity.local',
        defaultName: 'Anh Á (Quản trị viên)',
        roles: [
          RoleName.USER,
          RoleName.ADMIN,
          RoleName.CONTENT_EDITOR,
          RoleName.MODERATOR,
        ],
      },
    };

    const preset = presets[role] ?? presets.USER;
    const authRes = await this.authenticateVerifiedIdentity(
      {
        provider: 'GOOGLE',
        providerUserId: preset.providerUserId,
        email: preset.email,
        emailVerified: true,
        displayName: displayName?.trim() || preset.defaultName,
        avatarUrl: null,
      },
      meta,
    );

    await this.ensureRolesAssigned(authRes.user.id, preset.roles);
    const updatedRoles = await this.getUserRoleNames(authRes.user.id);
    return {
      ...authRes,
      user: {
        ...authRes.user,
        roles: updatedRoles,
      },
    };
  }

  private async ensureRolesAssigned(userId: string, roleNames: RoleName[]): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      for (const roleName of roleNames) {
        let roleEntity = await manager.findOne(Role, { where: { name: roleName } });
        if (!roleEntity) {
          roleEntity = await manager.save(
            manager.create(Role, {
              name: roleName,
              description: `Vai trò ${roleName}`,
            }),
          );
        }

        const existingLink = await manager.findOne(UserRole, {
          where: { userId, roleId: roleEntity.id },
        });
        if (!existingLink) {
          await manager.save(
            manager.create(UserRole, {
              userId,
              roleId: roleEntity.id,
            }),
          );
        }
      }
    });
  }

  async authenticateVerifiedIdentity(
    identity: VerifiedOAuthIdentity,
    meta: SessionClientMeta,
  ): Promise<AuthTokenResponse> {
    let isNewUser = false;

    const existingLink = await this.authProviderRepository.findOne({
      where: {
        provider: identity.provider,
        providerUserId: identity.providerUserId,
      },
      relations: { user: { userRoles: { role: true } } },
    });

    let user: User;

    if (existingLink) {
      user = existingLink.user;
      this.assertUserCanAuthenticate(user);
    } else {
      isNewUser = true;
      user = await this.createUserFromOAuthIdentity(identity);
    }

    const roles = await this.getUserRoleNames(user.id);
    const { accessToken, refreshToken, expiresIn } = await this.issueSessionTokens(
      user.id,
      randomUUID(),
      meta,
    );

    return {
      accessToken,
      refreshToken,
      expiresIn,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        roles,
        isNewUser,
      },
    };
  }

  async refreshSession(
    rawRefreshToken: string,
    meta: SessionClientMeta,
  ): Promise<AuthTokenResponse> {
    const tokenHash = this.hashToken(rawRefreshToken);
    const existingSession = await this.sessionRepository.findOne({
      where: { refreshTokenHash: tokenHash },
      relations: { user: true },
    });

    if (!existingSession) {
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Refresh token không hợp lệ',
      });
    }

    // Reuse detection: revoked or already-rotated token invalidates entire token family
    if (existingSession.revokedAt !== null || existingSession.replacedBySessionId !== null) {
      await this.sessionRepository.update(
        { tokenFamilyId: existingSession.tokenFamilyId, revokedAt: IsNull() },
        { revokedAt: new Date() },
      );

      await this.auditLogRepository.save(
        this.auditLogRepository.create({
          actorUserId: existingSession.userId,
          action: 'AUTH_REFRESH_REUSE_DETECTED',
          entityType: 'user_sessions',
          entityId: existingSession.id,
          metadata: { tokenFamilyId: existingSession.tokenFamilyId },
        }),
      );

      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Phát hiện phiên đăng nhập bất thường. Vui lòng đăng nhập lại.',
      });
    }

    if (existingSession.expiresAt <= new Date()) {
      await this.sessionRepository.update(
        { id: existingSession.id },
        { revokedAt: new Date() },
      );
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
      });
    }

    this.assertUserCanAuthenticate(existingSession.user);

    const { accessToken, refreshToken, expiresIn } = await this.rotateSessionTokens(
      existingSession,
      meta,
    );
    const roles = await this.getUserRoleNames(existingSession.user.id);

    return {
      accessToken,
      refreshToken,
      expiresIn,
      user: {
        id: existingSession.user.id,
        email: existingSession.user.email,
        displayName: existingSession.user.displayName,
        avatarUrl: existingSession.user.avatarUrl,
        roles,
        isNewUser: false,
      },
    };
  }

  async logout(userId: string, sessionId: string, rawRefreshToken?: string): Promise<void> {
    const now = new Date();
    await this.sessionRepository.update(
      { id: sessionId, userId, revokedAt: IsNull() },
      { revokedAt: now },
    );

    if (rawRefreshToken) {
      const tokenHash = this.hashToken(rawRefreshToken);
      await this.sessionRepository.update(
        { refreshTokenHash: tokenHash, userId, revokedAt: IsNull() },
        { revokedAt: now },
      );
    }
  }

  async logoutAll(userId: string): Promise<void> {
    await this.sessionRepository.update(
      { userId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  async listActiveSessions(userId: string, currentSessionId: string) {
    const sessions = await this.sessionRepository.find({
      where: {
        userId,
        revokedAt: IsNull(),
        expiresAt: MoreThan(new Date()),
      },
      order: { createdAt: 'DESC' },
    });

    return sessions.map((s) => ({
      id: s.id,
      deviceName: s.deviceName,
      ipAddress: s.ipAddress,
      userAgent: s.userAgent,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      isCurrent: s.id === currentSessionId,
    }));
  }

  async revokeSessionById(userId: string, targetSessionId: string): Promise<void> {
    const session = await this.sessionRepository.findOne({
      where: { id: targetSessionId, userId },
    });

    if (!session) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy phiên đăng nhập',
      });
    }

    if (!session.revokedAt) {
      session.revokedAt = new Date();
      await this.sessionRepository.save(session);
    }
  }

  async getMe(userId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: {
        userRoles: { role: true },
        authProviders: true,
        profile: true,
      },
    });

    if (!user) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy người dùng',
      });
    }

    return {
      id: user.id,
      email: user.email,
      username: user.username,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      status: user.status,
      countryCode: user.countryCode,
      language: user.language,
      timezone: user.timezone,
      roles: (user.userRoles ?? []).map((ur) => ur.role?.name).filter(Boolean),
      providers: (user.authProviders ?? []).map((ap) => ap.provider),
      profile: user.profile
        ? {
            experienceLevel: user.profile.experienceLevel,
            goals: user.profile.goals,
            preferredStyles: user.profile.preferredStyles,
            city: user.profile.city,
          }
        : null,
      createdAt: user.createdAt,
    };
  }

  private assertUserCanAuthenticate(user: User): void {
    if (
      !user ||
      user.deletedAt !== null ||
      user.status === 'DELETED' ||
      user.status === 'PENDING_DELETION'
    ) {
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Tài khoản không tồn tại hoặc đã bị xóa',
      });
    }
    if (user.status === 'SUSPENDED') {
      throw new ForbiddenException({
        code: 'ACCOUNT_SUSPENDED',
        message: 'Tài khoản của bạn đang bị tạm khóa',
      });
    }
  }

  private async createUserFromOAuthIdentity(identity: VerifiedOAuthIdentity): Promise<User> {
    return this.dataSource.transaction(async (manager) => {
      // Never auto-merge accounts by email; store email on users only if verified and unused
      let safeEmail: string | null = null;
      if (identity.email && identity.emailVerified) {
        const normalizedEmail = identity.email.trim().toLowerCase();
        const existingEmailUser = await manager
          .createQueryBuilder(User, 'u')
          .where('LOWER(u.email) = :email', { email: normalizedEmail })
          .andWhere('u.deleted_at IS NULL')
          .getOne();

        if (!existingEmailUser) {
          safeEmail = normalizedEmail;
        }
      }

      const newUser = manager.create(User, {
        email: safeEmail,
        displayName: identity.displayName.slice(0, 100),
        avatarUrl: identity.avatarUrl,
        status: 'ACTIVE',
        countryCode: 'VN',
        language: 'vi',
        timezone: 'Asia/Ho_Chi_Minh',
      });
      const savedUser = await manager.save(newUser);

      const authProvider = manager.create(AuthProvider, {
        userId: savedUser.id,
        provider: identity.provider,
        providerUserId: identity.providerUserId,
        providerEmail: identity.email,
      });
      await manager.save(authProvider);

      let userRoleEntity = await manager.findOne(Role, {
        where: { name: RoleName.USER },
      });
      if (!userRoleEntity) {
        userRoleEntity = await manager.save(
          manager.create(Role, {
            name: RoleName.USER,
            description: 'Người học/người tập Yoga',
          }),
        );
      }

      await manager.save(
        manager.create(UserRole, {
          userId: savedUser.id,
          roleId: userRoleEntity.id,
        }),
      );

      await manager.save(
        manager.create(UserProfile, {
          userId: savedUser.id,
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

      await manager.save(
        manager.create(AuditLog, {
          actorUserId: savedUser.id,
          action: 'AUTH_REGISTER',
          entityType: 'users',
          entityId: savedUser.id,
          metadata: { provider: identity.provider },
        }),
      );

      return savedUser;
    });
  }

  private async issueSessionTokens(
    userId: string,
    tokenFamilyId: string,
    meta: SessionClientMeta,
  ): Promise<{ accessToken: string; refreshToken: string; expiresIn: string }> {
    const refreshToken = randomBytes(48).toString('base64url');
    const refreshTokenHash = this.hashToken(refreshToken);
    const refreshTtlDays = Number(this.configService.get<string>('JWT_REFRESH_TTL_DAYS', '30'));
    const expiresAt = new Date(Date.now() + refreshTtlDays * 24 * 60 * 60 * 1000);

    const session = await this.sessionRepository.save(
      this.sessionRepository.create({
        userId,
        tokenFamilyId,
        refreshTokenHash,
        deviceName: meta.deviceName ?? null,
        ipAddress: meta.ipAddress ?? null,
        userAgent: meta.userAgent ?? null,
        expiresAt,
      }),
    );

    const { accessToken, expiresIn } = await this.signAccessToken(userId, session.id);
    return { accessToken, refreshToken, expiresIn };
  }

  private async rotateSessionTokens(
    oldSession: UserSession,
    meta: SessionClientMeta,
  ): Promise<{ accessToken: string; refreshToken: string; expiresIn: string }> {
    const refreshToken = randomBytes(48).toString('base64url');
    const refreshTokenHash = this.hashToken(refreshToken);
    const refreshTtlDays = Number(this.configService.get<string>('JWT_REFRESH_TTL_DAYS', '30'));
    const expiresAt = new Date(Date.now() + refreshTtlDays * 24 * 60 * 60 * 1000);

    const newSession = await this.dataSource.transaction(async (manager) => {
      const created = await manager.save(
        manager.create(UserSession, {
          userId: oldSession.userId,
          deviceId: oldSession.deviceId,
          tokenFamilyId: oldSession.tokenFamilyId,
          refreshTokenHash,
          deviceName: meta.deviceName ?? oldSession.deviceName,
          ipAddress: meta.ipAddress ?? oldSession.ipAddress,
          userAgent: meta.userAgent ?? oldSession.userAgent,
          expiresAt,
        }),
      );

      await manager.update(
        UserSession,
        { id: oldSession.id },
        {
          revokedAt: new Date(),
          replacedBySessionId: created.id,
        },
      );

      return created;
    });

    const { accessToken, expiresIn } = await this.signAccessToken(
      oldSession.userId,
      newSession.id,
    );
    return { accessToken, refreshToken, expiresIn };
  }

  private async signAccessToken(
    userId: string,
    sessionId: string,
  ): Promise<{ accessToken: string; expiresIn: string }> {
    const expiresIn = this.configService.get<string>('JWT_ACCESS_TTL', '15m');
    const secret = this.configService.get<string>('JWT_ACCESS_SECRET');
    const accessToken = await this.jwtService.signAsync(
      { sub: userId, sid: sessionId },
      { secret, expiresIn: expiresIn as any },
    );
    return { accessToken, expiresIn };
  }

  private async getUserRoleNames(userId: string): Promise<RoleName[]> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: { userRoles: { role: true } },
    });
    return (user?.userRoles ?? [])
      .map((ur) => ur.role?.name)
      .filter((name): name is RoleName => Boolean(name));
  }

  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
