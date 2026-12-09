import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialMvpSchema1700000000000 implements MigrationInterface {
  name = 'InitialMvpSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // =========================================================================
    // A. Accounts & Security
    // =========================================================================
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "email" VARCHAR(255) NULL,
        "username" VARCHAR(50) NULL,
        "display_name" VARCHAR(100) NOT NULL,
        "avatar_url" TEXT NULL,
        "status" VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
          CHECK ("status" IN ('ACTIVE', 'SUSPENDED', 'PENDING_DELETION', 'DELETED')),
        "country_code" CHAR(2) NOT NULL DEFAULT 'VN',
        "language" VARCHAR(10) NOT NULL DEFAULT 'vi',
        "timezone" VARCHAR(60) NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "deleted_at" TIMESTAMPTZ NULL
      );
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "uq_users_email_active"
      ON "users" (LOWER("email"))
      WHERE "email" IS NOT NULL AND "deleted_at" IS NULL;
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "uq_users_username_active"
      ON "users" (LOWER("username"))
      WHERE "username" IS NOT NULL AND "deleted_at" IS NULL;
    `);

    await queryRunner.query(`
      CREATE TABLE "auth_providers" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "provider" VARCHAR(20) NOT NULL CHECK ("provider" IN ('GOOGLE', 'FACEBOOK')),
        "provider_user_id" VARCHAR(255) NOT NULL,
        "provider_email" VARCHAR(255) NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT "uq_auth_providers_subject" UNIQUE ("provider", "provider_user_id")
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_auth_providers_user_id" ON "auth_providers" ("user_id");
    `);

    await queryRunner.query(`
      CREATE TABLE "roles" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" VARCHAR(30) NOT NULL UNIQUE,
        "description" TEXT NULL
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "user_roles" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "role_id" UUID NOT NULL REFERENCES "roles"("id") ON DELETE RESTRICT,
        "assigned_by" UUID NULL REFERENCES "users"("id") ON DELETE SET NULL,
        "assigned_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT "uq_user_roles_pair" UNIQUE ("user_id", "role_id")
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "user_devices" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "platform" VARCHAR(20) NOT NULL CHECK ("platform" IN ('ANDROID', 'IOS', 'WEB')),
        "push_token" TEXT NOT NULL,
        "device_name" VARCHAR(100) NULL,
        "last_seen_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT "uq_user_devices_push_token" UNIQUE ("push_token")
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_user_devices_user_id" ON "user_devices" ("user_id");
    `);

    await queryRunner.query(`
      CREATE TABLE "user_sessions" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "device_id" UUID NULL REFERENCES "user_devices"("id") ON DELETE SET NULL,
        "token_family_id" UUID NOT NULL,
        "refresh_token_hash" VARCHAR(255) NOT NULL UNIQUE,
        "device_name" VARCHAR(100) NULL,
        "ip_address" VARCHAR(45) NULL,
        "user_agent" TEXT NULL,
        "expires_at" TIMESTAMPTZ NOT NULL,
        "revoked_at" TIMESTAMPTZ NULL,
        "replaced_by_session_id" UUID NULL REFERENCES "user_sessions"("id") ON DELETE SET NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_user_sessions_user_active"
      ON "user_sessions" ("user_id", "revoked_at", "expires_at");
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_user_sessions_family"
      ON "user_sessions" ("token_family_id");
    `);

    // =========================================================================
    // B. Profiles, Teachers & Studios
    // =========================================================================
    await queryRunner.query(`
      CREATE TABLE "user_profiles" (
        "user_id" UUID PRIMARY KEY REFERENCES "users"("id") ON DELETE CASCADE,
        "bio" TEXT NULL,
        "city" VARCHAR(100) NULL,
        "country_code" CHAR(2) NOT NULL DEFAULT 'VN',
        "experience_level" VARCHAR(20) NOT NULL DEFAULT 'BEGINNER'
          CHECK ("experience_level" IN ('BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED')),
        "goals" JSONB NOT NULL DEFAULT '[]'::jsonb,
        "preferred_styles" JSONB NOT NULL DEFAULT '[]'::jsonb,
        "privacy_settings" JSONB NOT NULL DEFAULT '{"profileVisibility":"PUBLIC","practiceLogVisibility":"PRIVATE"}'::jsonb,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "teacher_profiles" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" UUID NOT NULL UNIQUE REFERENCES "users"("id") ON DELETE CASCADE,
        "introduction" TEXT NULL,
        "experience_years" SMALLINT NULL CHECK ("experience_years" IS NULL OR "experience_years" >= 0),
        "teaching_languages" JSONB NOT NULL DEFAULT '["vi"]'::jsonb,
        "verification_status" VARCHAR(20) NOT NULL DEFAULT 'NOT_SUBMITTED'
          CHECK ("verification_status" IN ('NOT_SUBMITTED', 'PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED')),
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "teacher_certificates" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "teacher_id" UUID NOT NULL REFERENCES "teacher_profiles"("id") ON DELETE CASCADE,
        "certificate_name" VARCHAR(200) NOT NULL,
        "issuing_organization" VARCHAR(200) NOT NULL,
        "issue_date" DATE NULL,
        "expiry_date" DATE NULL,
        "document_storage_key" TEXT NOT NULL,
        "verification_status" VARCHAR(20) NOT NULL DEFAULT 'PENDING'
          CHECK ("verification_status" IN ('PENDING', 'VERIFIED', 'REJECTED')),
        "reviewed_by" UUID NULL REFERENCES "users"("id") ON DELETE SET NULL,
        "reviewed_at" TIMESTAMPTZ NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "studios" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "owner_user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
        "name" VARCHAR(200) NOT NULL,
        "description" TEXT NULL,
        "address" TEXT NULL,
        "city" VARCHAR(100) NULL,
        "country_code" CHAR(2) NOT NULL DEFAULT 'VN',
        "latitude" NUMERIC(10, 7) NULL,
        "longitude" NUMERIC(10, 7) NULL,
        "phone" VARCHAR(30) NULL,
        "email" VARCHAR(255) NULL,
        "website" TEXT NULL,
        "status" VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
          CHECK ("status" IN ('DRAFT', 'PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED')),
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "studio_teachers" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "studio_id" UUID NOT NULL REFERENCES "studios"("id") ON DELETE CASCADE,
        "teacher_user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "status" VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
          CHECK ("status" IN ('PENDING', 'ACTIVE', 'INACTIVE')),
        "joined_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT "uq_studio_teachers_pair" UNIQUE ("studio_id", "teacher_user_id")
      );
    `);

    // =========================================================================
    // C. Yoga Learning Content
    // =========================================================================
    await queryRunner.query(`
      CREATE TABLE "yoga_categories" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "parent_id" UUID NULL REFERENCES "yoga_categories"("id") ON DELETE SET NULL,
        "name_vi" VARCHAR(150) NOT NULL,
        "slug" VARCHAR(180) NOT NULL UNIQUE,
        "description" TEXT NULL,
        "sort_order" INT NOT NULL DEFAULT 0,
        "status" VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
          CHECK ("status" IN ('ACTIVE', 'INACTIVE'))
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "yoga_styles" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "name_vi" VARCHAR(100) NOT NULL,
        "slug" VARCHAR(120) NOT NULL UNIQUE,
        "description" TEXT NULL,
        "status" VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
          CHECK ("status" IN ('ACTIVE', 'INACTIVE'))
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "yoga_poses" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "category_id" UUID NULL REFERENCES "yoga_categories"("id") ON DELETE SET NULL,
        "name_vi" VARCHAR(200) NOT NULL,
        "sanskrit_name" VARCHAR(200) NULL,
        "slug" VARCHAR(220) NOT NULL UNIQUE,
        "description" TEXT NOT NULL,
        "instructions" TEXT NOT NULL,
        "benefits" TEXT NULL,
        "precautions" TEXT NOT NULL,
        "difficulty_level" VARCHAR(20) NOT NULL
          CHECK ("difficulty_level" IN ('BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED')),
        "cover_storage_key" TEXT NULL,
        "review_status" VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
          CHECK ("review_status" IN ('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'ARCHIVED')),
        "created_by" UUID NULL REFERENCES "users"("id") ON DELETE SET NULL,
        "reviewed_by" UUID NULL REFERENCES "users"("id") ON DELETE SET NULL,
        "published_at" TIMESTAMPTZ NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_yoga_poses_catalog"
      ON "yoga_poses" ("review_status", "category_id", "difficulty_level");
    `);

    await queryRunner.query(`
      CREATE TABLE "pose_media" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "pose_id" UUID NOT NULL REFERENCES "yoga_poses"("id") ON DELETE CASCADE,
        "media_type" VARCHAR(20) NOT NULL CHECK ("media_type" IN ('IMAGE', 'VIDEO')),
        "storage_key" TEXT NULL,
        "external_provider" VARCHAR(20) NULL CHECK ("external_provider" IS NULL OR "external_provider" IN ('YOUTUBE', 'VIMEO')),
        "external_url" TEXT NULL,
        "thumbnail_key" TEXT NULL,
        "sort_order" INT NOT NULL DEFAULT 0,
        CONSTRAINT "chk_pose_media_source" CHECK (
          ("media_type" = 'IMAGE' AND "storage_key" IS NOT NULL)
          OR ("media_type" = 'VIDEO' AND ("external_url" IS NOT NULL OR "storage_key" IS NOT NULL))
        )
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "pose_styles" (
        "pose_id" UUID NOT NULL REFERENCES "yoga_poses"("id") ON DELETE CASCADE,
        "style_id" UUID NOT NULL REFERENCES "yoga_styles"("id") ON DELETE CASCADE,
        PRIMARY KEY ("pose_id", "style_id")
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "learning_programs" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "title" VARCHAR(200) NOT NULL,
        "slug" VARCHAR(220) NOT NULL UNIQUE,
        "summary" TEXT NOT NULL,
        "description" TEXT NOT NULL,
        "difficulty_level" VARCHAR(20) NOT NULL
          CHECK ("difficulty_level" IN ('BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED')),
        "goal_type" VARCHAR(40) NOT NULL,
        "estimated_days" SMALLINT NOT NULL CHECK ("estimated_days" > 0),
        "cover_storage_key" TEXT NULL,
        "review_status" VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
          CHECK ("review_status" IN ('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'ARCHIVED')),
        "created_by" UUID NULL REFERENCES "users"("id") ON DELETE SET NULL,
        "reviewed_by" UUID NULL REFERENCES "users"("id") ON DELETE SET NULL,
        "published_at" TIMESTAMPTZ NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_learning_programs_catalog"
      ON "learning_programs" ("review_status", "difficulty_level");
    `);

    await queryRunner.query(`
      CREATE TABLE "lessons" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "title" VARCHAR(200) NOT NULL,
        "summary" TEXT NULL,
        "content" TEXT NOT NULL,
        "video_provider" VARCHAR(20) NULL
          CHECK ("video_provider" IS NULL OR "video_provider" IN ('YOUTUBE', 'VIMEO', 'STORAGE')),
        "video_url" TEXT NULL,
        "video_storage_key" TEXT NULL,
        "duration_minutes" SMALLINT NOT NULL CHECK ("duration_minutes" > 0),
        "difficulty_level" VARCHAR(20) NOT NULL
          CHECK ("difficulty_level" IN ('BEGINNER', 'BASIC', 'INTERMEDIATE', 'ADVANCED')),
        "review_status" VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
          CHECK ("review_status" IN ('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'ARCHIVED')),
        "created_by" UUID NULL REFERENCES "users"("id") ON DELETE SET NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_lessons_review_status" ON "lessons" ("review_status");
    `);

    await queryRunner.query(`
      CREATE TABLE "program_lessons" (
        "program_id" UUID NOT NULL REFERENCES "learning_programs"("id") ON DELETE CASCADE,
        "lesson_id" UUID NOT NULL REFERENCES "lessons"("id") ON DELETE CASCADE,
        "sequence_no" INT NOT NULL CHECK ("sequence_no" > 0),
        "is_required" BOOLEAN NOT NULL DEFAULT TRUE,
        PRIMARY KEY ("program_id", "lesson_id"),
        CONSTRAINT "uq_program_lessons_sequence" UNIQUE ("program_id", "sequence_no")
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "lesson_poses" (
        "lesson_id" UUID NOT NULL REFERENCES "lessons"("id") ON DELETE CASCADE,
        "pose_id" UUID NOT NULL REFERENCES "yoga_poses"("id") ON DELETE CASCADE,
        "sequence_no" INT NOT NULL CHECK ("sequence_no" > 0),
        "hold_seconds" INT NULL CHECK ("hold_seconds" IS NULL OR "hold_seconds" > 0),
        PRIMARY KEY ("lesson_id", "pose_id")
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "user_program_enrollments" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "program_id" UUID NOT NULL REFERENCES "learning_programs"("id") ON DELETE CASCADE,
        "status" VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
          CHECK ("status" IN ('ACTIVE', 'COMPLETED', 'PAUSED')),
        "started_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "completed_at" TIMESTAMPTZ NULL,
        CONSTRAINT "uq_user_program_enrollments" UNIQUE ("user_id", "program_id")
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "user_lesson_progress" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "lesson_id" UUID NOT NULL REFERENCES "lessons"("id") ON DELETE CASCADE,
        "status" VARCHAR(20) NOT NULL DEFAULT 'NOT_STARTED'
          CHECK ("status" IN ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED')),
        "progress_percent" SMALLINT NOT NULL DEFAULT 0
          CHECK ("progress_percent" BETWEEN 0 AND 100),
        "last_position_seconds" INT NOT NULL DEFAULT 0
          CHECK ("last_position_seconds" >= 0),
        "started_at" TIMESTAMPTZ NULL,
        "completed_at" TIMESTAMPTZ NULL,
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT "uq_user_lesson_progress" UNIQUE ("user_id", "lesson_id")
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "saved_poses" (
        "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "pose_id" UUID NOT NULL REFERENCES "yoga_poses"("id") ON DELETE CASCADE,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY ("user_id", "pose_id")
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "saved_lessons" (
        "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "lesson_id" UUID NOT NULL REFERENCES "lessons"("id") ON DELETE CASCADE,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY ("user_id", "lesson_id")
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "saved_programs" (
        "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "program_id" UUID NOT NULL REFERENCES "learning_programs"("id") ON DELETE CASCADE,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY ("user_id", "program_id")
      );
    `);

    // =========================================================================
    // D. Practice Logs
    // =========================================================================
    await queryRunner.query(`
      CREATE TABLE "practice_logs" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "practice_date" DATE NOT NULL,
        "started_at" TIMESTAMPTZ NULL,
        "duration_minutes" INT NOT NULL CHECK ("duration_minutes" > 0),
        "style_id" UUID NULL REFERENCES "yoga_styles"("id") ON DELETE SET NULL,
        "program_id" UUID NULL REFERENCES "learning_programs"("id") ON DELETE SET NULL,
        "notes" TEXT NULL,
        "visibility" VARCHAR(20) NOT NULL DEFAULT 'PRIVATE'
          CHECK ("visibility" IN ('PRIVATE', 'FOLLOWERS', 'PUBLIC')),
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_practice_logs_user_date"
      ON "practice_logs" ("user_id", "practice_date" DESC);
    `);

    // =========================================================================
    // E. Community
    // =========================================================================
    await queryRunner.query(`
      CREATE TABLE "posts" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "content" TEXT NOT NULL,
        "visibility" VARCHAR(20) NOT NULL DEFAULT 'PUBLIC'
          CHECK ("visibility" IN ('PUBLIC', 'FOLLOWERS', 'PRIVATE')),
        "status" VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
          CHECK ("status" IN ('ACTIVE', 'HIDDEN', 'REMOVED')),
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "deleted_at" TIMESTAMPTZ NULL
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_posts_active_created_at"
      ON "posts" ("created_at" DESC)
      WHERE "status" = 'ACTIVE' AND "deleted_at" IS NULL;
    `);

    await queryRunner.query(`
      CREATE TABLE "post_media" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "post_id" UUID NOT NULL REFERENCES "posts"("id") ON DELETE CASCADE,
        "media_type" VARCHAR(20) NOT NULL CHECK ("media_type" IN ('IMAGE')),
        "storage_key" TEXT NOT NULL,
        "thumbnail_key" TEXT NULL,
        "sort_order" INT NOT NULL DEFAULT 0
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "comments" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "post_id" UUID NOT NULL REFERENCES "posts"("id") ON DELETE CASCADE,
        "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "parent_comment_id" UUID NULL REFERENCES "comments"("id") ON DELETE CASCADE,
        "content" TEXT NOT NULL,
        "status" VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
          CHECK ("status" IN ('ACTIVE', 'HIDDEN', 'REMOVED')),
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_comments_post_created"
      ON "comments" ("post_id", "created_at");
    `);

    await queryRunner.query(`
      CREATE TABLE "post_likes" (
        "post_id" UUID NOT NULL REFERENCES "posts"("id") ON DELETE CASCADE,
        "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY ("post_id", "user_id")
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "user_follows" (
        "follower_user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "following_user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY ("follower_user_id", "following_user_id"),
        CONSTRAINT "chk_user_follows_not_self" CHECK ("follower_user_id" <> "following_user_id")
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "blocks" (
        "blocker_user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "blocked_user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY ("blocker_user_id", "blocked_user_id"),
        CONSTRAINT "chk_blocks_not_self" CHECK ("blocker_user_id" <> "blocked_user_id")
      );
    `);

    // =========================================================================
    // F. Notifications, Reports & Audit Logs
    // =========================================================================
    await queryRunner.query(`
      CREATE TABLE "notifications" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "type" VARCHAR(50) NOT NULL,
        "title" VARCHAR(200) NOT NULL,
        "body" TEXT NOT NULL,
        "reference_type" VARCHAR(50) NULL,
        "reference_id" UUID NULL,
        "read_at" TIMESTAMPTZ NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_notifications_user_created"
      ON "notifications" ("user_id", "created_at" DESC);
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_notifications_user_unread"
      ON "notifications" ("user_id", "created_at" DESC)
      WHERE "read_at" IS NULL;
    `);

    await queryRunner.query(`
      CREATE TABLE "reports" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "reporter_user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "target_type" VARCHAR(30) NOT NULL
          CHECK ("target_type" IN ('USER', 'POST', 'COMMENT', 'POSE', 'LESSON', 'STUDIO')),
        "target_id" UUID NOT NULL,
        "reason" VARCHAR(100) NOT NULL,
        "description" TEXT NULL,
        "status" VARCHAR(20) NOT NULL DEFAULT 'PENDING'
          CHECK ("status" IN ('PENDING', 'REVIEWING', 'RESOLVED', 'DISMISSED')),
        "reviewed_by" UUID NULL REFERENCES "users"("id") ON DELETE SET NULL,
        "reviewed_at" TIMESTAMPTZ NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE "audit_logs" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "actor_user_id" UUID NULL REFERENCES "users"("id") ON DELETE SET NULL,
        "action" VARCHAR(100) NOT NULL,
        "entity_type" VARCHAR(50) NOT NULL,
        "entity_id" UUID NULL,
        "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_audit_logs_entity"
      ON "audit_logs" ("entity_type", "entity_id", "created_at" DESC);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const tables = [
      'audit_logs',
      'reports',
      'notifications',
      'blocks',
      'user_follows',
      'post_likes',
      'comments',
      'post_media',
      'posts',
      'practice_logs',
      'saved_programs',
      'saved_lessons',
      'saved_poses',
      'user_lesson_progress',
      'user_program_enrollments',
      'lesson_poses',
      'program_lessons',
      'lessons',
      'learning_programs',
      'pose_styles',
      'pose_media',
      'yoga_poses',
      'yoga_styles',
      'yoga_categories',
      'studio_teachers',
      'studios',
      'teacher_certificates',
      'teacher_profiles',
      'user_profiles',
      'user_sessions',
      'user_devices',
      'user_roles',
      'roles',
      'auth_providers',
      'users',
    ];

    for (const table of tables) {
      await queryRunner.query(`DROP TABLE IF EXISTS "${table}" CASCADE;`);
    }
  }
}
