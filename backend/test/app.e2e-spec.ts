import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import helmet from 'helmet';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { ResponseTransformInterceptor } from '../src/common/interceptors/response-transform.interceptor';
import {
  OAuthVerifierService,
  VerifiedOAuthIdentity,
} from '../src/modules/auth/oauth-verifier.service';

describe('Yoga Community MVP — Full-Stack E2E (PostgreSQL)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  const createdUserIds: string[] = [];

  const mockOAuthVerifier = {
    verifyGoogleIdToken: jest.fn(
      async (token: string): Promise<VerifiedOAuthIdentity> => {
        if (token === 'valid-google-user-a') {
          return {
            provider: 'GOOGLE',
            providerUserId: 'e2e-google-sub-a',
            email: 'e2e_user_a@yogacommunity.test',
            emailVerified: true,
            displayName: 'E2E User A',
            avatarUrl: null,
          };
        }
        throw new Error('Invalid token');
      },
    ),
    verifyFacebookAccessToken: jest.fn(
      async (token: string): Promise<VerifiedOAuthIdentity> => {
        if (token === 'valid-fb-user-b') {
          return {
            provider: 'FACEBOOK',
            providerUserId: 'e2e-fb-sub-b',
            email: null, // Verify login works even when provider omits email
            emailVerified: false,
            displayName: 'E2E User B',
            avatarUrl: null,
          };
        }
        throw new Error('Invalid token');
      },
    ),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(OAuthVerifierService)
      .useValue(mockOAuthVerifier)
      .compile();

    app = moduleFixture.createNestApplication();
    app.use(helmet());
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new ResponseTransformInterceptor());

    await app.init();
    dataSource = app.get(DataSource);
  });

  afterAll(async () => {
    if (dataSource?.isInitialized && createdUserIds.length > 0) {
      await dataSource.query(`DELETE FROM "users" WHERE "id" = ANY($1::uuid[]);`, [
        createdUserIds,
      ]);
    }
    if (app) {
      await app.close();
    }
  });

  it('1. Health check reports PostgreSQL up with standard envelope & X-Request-Id', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200);

    expect(res.headers['x-request-id']).toBeDefined();
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.database).toBe('up');
    expect(res.body.meta.requestId).toBeDefined();
  });

  it('2. Full MVP journey: OAuth, rotation/reuse detection, IDOR, enrollment, private logs, community block/report, account deletion', async () => {
    const server = app.getHttpServer();

    // --- A. User A logs in via Google ---
    const loginA = await request(server)
      .post('/api/v1/auth/google')
      .send({ idToken: 'valid-google-user-a', deviceName: 'Pixel 8 E2E' })
      .expect(200);

    const userAId: string = loginA.body.data.user.id;
    createdUserIds.push(userAId);
    const refreshA1: string = loginA.body.data.refreshToken;
    let accessA: string = loginA.body.data.accessToken;

    // Rotate refresh token once
    const rotated = await request(server)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: refreshA1 })
      .expect(200);
    const refreshA2: string = rotated.body.data.refreshToken;
    expect(refreshA2).not.toBe(refreshA1);

    // Replaying old refreshA1 triggers reuse detection and revokes refreshA2 too
    await request(server)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: refreshA1 })
      .expect(401);
    await request(server)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: refreshA2 })
      .expect(401);

    // Fresh login for User A to continue journey
    const loginA2 = await request(server)
      .post('/api/v1/auth/google')
      .send({ idToken: 'valid-google-user-a', deviceName: 'Pixel 8 E2E' })
      .expect(200);
    accessA = loginA2.body.data.accessToken;

    // User A sets profile to PRIVATE
    await request(server)
      .patch('/api/v1/users/me/profile')
      .set('Authorization', `Bearer ${accessA}`)
      .send({
        city: 'TP. Hồ Chí Minh',
        experienceLevel: 'BASIC',
        privacySettings: { profileVisibility: 'PRIVATE' },
      })
      .expect(200);

    // --- B. User B logs in via Facebook (without email) ---
    const loginB = await request(server)
      .post('/api/v1/auth/facebook')
      .send({ accessToken: 'valid-fb-user-b', deviceName: 'Galaxy S24 E2E' })
      .expect(200);

    const userBId: string = loginB.body.data.user.id;
    createdUserIds.push(userBId);
    const accessB: string = loginB.body.data.accessToken;

    // IDOR check: User B CANNOT read User A's private profile
    await request(server)
      .get(`/api/v1/users/${userAId}`)
      .set('Authorization', `Bearer ${accessB}`)
      .expect(403);

    // --- C. Learning Enrollment & Lesson Progress ---
    const programsRes = await request(server)
      .get('/api/v1/learning/programs')
      .expect(200);
    const program = programsRes.body.data.items[0];
    expect(program).toBeDefined();

    const progDetail = await request(server)
      .get(`/api/v1/learning/programs/${program.id}`)
      .expect(200);
    const firstLessonId: string = progDetail.body.data.lessons[0].id;

    // Unenrolled User B cannot record progress on lesson -> 403 FORBIDDEN
    await request(server)
      .put(`/api/v1/learning/lessons/${firstLessonId}/progress`)
      .set('Authorization', `Bearer ${accessB}`)
      .send({ status: 'COMPLETED', progressPercent: 100 })
      .expect(403);

    // Enroll User B, then record progress -> 200 OK
    await request(server)
      .post(`/api/v1/learning/programs/${program.id}/enroll`)
      .set('Authorization', `Bearer ${accessB}`)
      .expect(201);

    await request(server)
      .put(`/api/v1/learning/lessons/${firstLessonId}/progress`)
      .set('Authorization', `Bearer ${accessB}`)
      .send({ status: 'IN_PROGRESS', progressPercent: 50, lastPositionSeconds: 240 })
      .expect(200);

    const progressRes = await request(server)
      .get('/api/v1/users/me/learning-progress')
      .set('Authorization', `Bearer ${accessB}`)
      .expect(200);
    expect(progressRes.body.data.resumeLesson.lessonId).toBe(firstLessonId);

    // --- D. Private Practice Log & Summary ---
    const logCreate = await request(server)
      .post('/api/v1/practice-logs')
      .set('Authorization', `Bearer ${accessB}`)
      .send({
        practiceDate: new Date().toISOString().slice(0, 10),
        durationMinutes: 30,
        notes: 'Nhật ký riêng tư E2E',
      })
      .expect(201);

    const logId: string = logCreate.body.data.id;
    expect(logCreate.body.data.visibility).toBe('PRIVATE');

    // User A CANNOT read User B's private practice log -> 404
    await request(server)
      .get(`/api/v1/practice-logs/${logId}`)
      .set('Authorization', `Bearer ${accessA}`)
      .expect(404);

    const summaryB = await request(server)
      .get('/api/v1/practice-logs/summary')
      .set('Authorization', `Bearer ${accessB}`)
      .expect(200);
    expect(summaryB.body.data.totalSessions).toBe(1);
    expect(summaryB.body.data.totalMinutes).toBe(30);

    // --- E. Community Post, Like, Comment, Notification, Report & Block ---
    const postRes = await request(server)
      .post('/api/v1/posts')
      .set('Authorization', `Bearer ${accessB}`)
      .send({ content: 'Hôm nay tập Hatha rất thư giãn!', visibility: 'PUBLIC' })
      .expect(201);
    const postId: string = postRes.body.data.id;
    expect(postRes.body.data.isCommunityContent).toBe(true);

    // User A likes & comments on User B's post
    await request(server)
      .post(`/api/v1/posts/${postId}/likes`)
      .set('Authorization', `Bearer ${accessA}`)
      .expect(200);

    await request(server)
      .post(`/api/v1/posts/${postId}/comments`)
      .set('Authorization', `Bearer ${accessA}`)
      .send({ content: 'Tuyệt vời quá!' })
      .expect(201);

    // User B receives notifications
    const notifsB = await request(server)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${accessB}`)
      .expect(200);
    expect(notifsB.body.data.unreadCount).toBeGreaterThanOrEqual(2);

    // User A reports post
    await request(server)
      .post('/api/v1/reports')
      .set('Authorization', `Bearer ${accessA}`)
      .send({ targetType: 'POST', targetId: postId, reason: 'TEST_REPORT' })
      .expect(201);

    // User A blocks User B -> User A can no longer view User B's post
    await request(server)
      .post(`/api/v1/users/${userBId}/block`)
      .set('Authorization', `Bearer ${accessA}`)
      .expect(200);

    await request(server)
      .get(`/api/v1/posts/${postId}`)
      .set('Authorization', `Bearer ${accessA}`)
      .expect(403);

    const feedA = await request(server)
      .get('/api/v1/feed')
      .set('Authorization', `Bearer ${accessA}`)
      .expect(200);
    const idsInFeedA = feedA.body.data.items.map((p: { id: string }) => p.id);
    expect(idsInFeedA).not.toContain(postId);

    // --- F. Account Deletion immediately invalidates access ---
    await request(server)
      .delete('/api/v1/users/me')
      .set('Authorization', `Bearer ${accessA}`)
      .send({ reason: 'E2E cleanup test' })
      .expect(200);

    await request(server)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessA}`)
      .expect(401);
  });
});
