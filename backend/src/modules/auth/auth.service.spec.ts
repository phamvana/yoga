import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { AuthService } from './auth.service';
import { OAuthVerifierService } from './oauth-verifier.service';

describe('AuthService (Phase 2 Security & Sessions)', () => {
  let service: AuthService;
  let sessionRepo: Record<string, jest.Mock>;
  let auditRepo: Record<string, jest.Mock>;
  let userRepo: Record<string, jest.Mock>;
  let authProviderRepo: Record<string, jest.Mock>;
  let dataSource: { transaction: jest.Mock };

  beforeEach(() => {
    sessionRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      save: jest.fn(),
      create: jest.fn((v) => v),
      update: jest.fn(),
    };
    auditRepo = {
      save: jest.fn(),
      create: jest.fn((v) => v),
    };
    userRepo = {
      findOne: jest.fn(),
    };
    authProviderRepo = {
      findOne: jest.fn(),
    };
    dataSource = {
      transaction: jest.fn(),
    };

    const jwtService = {
      signAsync: jest.fn().mockResolvedValue('mock-jwt-access-token'),
    } as unknown as JwtService;

    const configService = {
      get: jest.fn((key: string, def?: string) => {
        if (key === 'JWT_ACCESS_SECRET') return 'test-secret-32-chars-minimum-value';
        if (key === 'JWT_ACCESS_TTL') return '15m';
        if (key === 'JWT_REFRESH_TTL_DAYS') return '30';
        return def;
      }),
    } as unknown as ConfigService;

    const oauthVerifier = {
      verifyGoogleIdToken: jest.fn(),
      verifyFacebookAccessToken: jest.fn(),
    } as unknown as OAuthVerifierService;

    service = new AuthService(
      dataSource as unknown as DataSource,
      jwtService,
      configService,
      oauthVerifier,
      userRepo as any,
      authProviderRepo as any,
      sessionRepo as any,
      auditRepo as any,
    );
  });

  it('rejects unknown refresh token with 401 UNAUTHENTICATED', async () => {
    sessionRepo.findOne.mockResolvedValueOnce(null);

    await expect(service.refreshSession('invalid-token', {})).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('revokes entire token family and writes audit log on refresh token reuse', async () => {
    sessionRepo.findOne.mockResolvedValueOnce({
      id: 'session-old',
      userId: 'user-1',
      tokenFamilyId: 'family-abc',
      revokedAt: new Date('2026-01-01T00:00:00Z'),
      replacedBySessionId: 'session-new',
      expiresAt: new Date(Date.now() + 60_000),
      user: { id: 'user-1', status: 'ACTIVE', deletedAt: null },
    });

    await expect(service.refreshSession('reused-token', {})).rejects.toThrow(
      UnauthorizedException,
    );

    expect(sessionRepo.update).toHaveBeenCalledWith(
      expect.objectContaining({ tokenFamilyId: 'family-abc' }),
      expect.objectContaining({ revokedAt: expect.any(Date) }),
    );
    expect(auditRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        actorUserId: 'user-1',
        action: 'AUTH_REFRESH_REUSE_DETECTED',
      }),
    );
  });

  it('prevents user from revoking another user session', async () => {
    sessionRepo.findOne.mockResolvedValueOnce(null);

    await expect(
      service.revokeSessionById('user-1', 'session-owned-by-user-2'),
    ).rejects.toThrow(NotFoundException);
  });

  it('revokes current session on logout', async () => {
    await service.logout('user-1', 'session-1', 'raw-refresh-token');

    expect(sessionRepo.update).toHaveBeenCalledTimes(2);
  });

  it('strictly forbids dev-login when NODE_ENV is not development or ENABLE_DEV_AUTH is not true', async () => {
    await expect(
      service.loginDevAccount('Tester', 'USER', {}),
    ).rejects.toThrow();
    await expect(
      service.loginDevAccount('Admin Tester', 'ADMIN', {}),
    ).rejects.toThrow();
  });
});
