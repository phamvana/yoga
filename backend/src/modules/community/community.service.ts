import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, IsNull, Repository } from 'typeorm';
import { MediaService } from '../media/media.service';
import { NotificationsService } from '../notifications/notifications.service';
import { User } from '../users/entities/user.entity';
import {
  CreateCommentDto,
  CreatePostDto,
  CreateReportDto,
  FeedQueryDto,
  ListCommentsQueryDto,
} from './dto/community.dto';
import { Comment } from './entities/comment.entity';
import { PostMedia } from './entities/post-media.entity';
import { Post } from './entities/post.entity';
import { Report, ReportTargetType } from './entities/report.entity';
import { Block, PostLike, UserFollow } from './entities/social-relations.entity';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface FeedCursorPayload {
  createdAt: string;
  id: string;
}

@Injectable()
export class CommunityService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Post)
    private readonly postRepository: Repository<Post>,
    @InjectRepository(PostMedia)
    private readonly postMediaRepository: Repository<PostMedia>,
    @InjectRepository(Comment)
    private readonly commentRepository: Repository<Comment>,
    @InjectRepository(PostLike)
    private readonly postLikeRepository: Repository<PostLike>,
    @InjectRepository(UserFollow)
    private readonly followRepository: Repository<UserFollow>,
    @InjectRepository(Block)
    private readonly blockRepository: Repository<Block>,
    @InjectRepository(Report)
    private readonly reportRepository: Repository<Report>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly mediaService: MediaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async getFeed(viewerId: string, query: FeedQueryDto) {
    const limit = query.limit ?? 20;
    const scope = query.scope ?? 'all';

    const qb = this.postRepository
      .createQueryBuilder('post')
      .innerJoinAndSelect('post.author', 'author')
      .leftJoinAndSelect('post.media', 'media')
      .where('post.status = :active', { active: 'ACTIVE' })
      .andWhere('post.deleted_at IS NULL')
      .andWhere('author.status = :authorActive', { authorActive: 'ACTIVE' })
      .andWhere('author.deleted_at IS NULL')
      // Exclude posts from users blocked by viewer OR users who blocked viewer
      .andWhere(
        `NOT EXISTS (
          SELECT 1 FROM blocks b
          WHERE (b.blocker_user_id = :viewerId AND b.blocked_user_id = post.user_id)
             OR (b.blocker_user_id = post.user_id AND b.blocked_user_id = :viewerId)
        )`,
        { viewerId },
      );

    if (scope === 'following') {
      qb.andWhere(
        `(
          post.user_id = :viewerId
          OR (
            post.visibility IN ('PUBLIC', 'FOLLOWERS')
            AND EXISTS (
              SELECT 1 FROM user_follows f
              WHERE f.follower_user_id = :viewerId AND f.following_user_id = post.user_id
            )
          )
        )`,
        { viewerId },
      );
    } else {
      qb.andWhere(
        `(
          post.visibility = 'PUBLIC'
          OR post.user_id = :viewerId
          OR (
            post.visibility = 'FOLLOWERS'
            AND EXISTS (
              SELECT 1 FROM user_follows f
              WHERE f.follower_user_id = :viewerId AND f.following_user_id = post.user_id
            )
          )
        )`,
        { viewerId },
      );
    }

    if (query.cursor) {
      const decoded = this.decodeCursor(query.cursor);
      qb.andWhere(
        '(post.created_at < :cursorDate OR (post.created_at = :cursorDate AND post.id < :cursorId))',
        {
          cursorDate: new Date(decoded.createdAt),
          cursorId: decoded.id,
        },
      );
    }

    qb.orderBy('post.createdAt', 'DESC')
      .addOrderBy('post.id', 'DESC')
      .take(limit + 1);

    const rows = await qb.getMany();
    const hasMore = rows.length > limit;
    const posts = hasMore ? rows.slice(0, limit) : rows;

    const mapped = await this.enrichPosts(posts, viewerId);
    const last = posts[posts.length - 1];
    const nextCursor =
      hasMore && last
        ? this.encodeCursor({
            createdAt: last.createdAt.toISOString(),
            id: last.id,
          })
        : null;

    return {
      items: mapped,
      nextCursor,
      hasMore,
    };
  }

  async createPost(userId: string, dto: CreatePostDto) {
    const saved = await this.dataSource.transaction(async (manager) => {
      const post = await manager.save(
        manager.create(Post, {
          userId,
          content: dto.content.trim(),
          visibility: dto.visibility ?? 'PUBLIC',
          status: 'ACTIVE',
        }),
      );

      if (dto.imageKeys && dto.imageKeys.length > 0) {
        await manager.save(
          dto.imageKeys.map((key, idx) =>
            manager.create(PostMedia, {
              postId: post.id,
              mediaType: 'IMAGE',
              storageKey: key.trim(),
              sortOrder: idx,
            }),
          ),
        );
      }

      return post;
    });

    return this.getPostDetail(userId, saved.id);
  }

  async getPostDetail(viewerId: string, postId: string) {
    const post = await this.postRepository.findOne({
      where: { id: postId, status: 'ACTIVE', deletedAt: IsNull() },
      relations: { author: true, media: true },
    });

    if (!post || !post.author || post.author.status !== 'ACTIVE' || post.author.deletedAt) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy bài viết',
      });
    }

    await this.assertCanViewPost(viewerId, post);
    const [enriched] = await this.enrichPosts([post], viewerId);
    return enriched;
  }

  async deleteMyPost(userId: string, postId: string) {
    const post = await this.postRepository.findOne({
      where: { id: postId, userId, deletedAt: IsNull() },
    });

    if (!post) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy bài viết của bạn',
      });
    }

    post.status = 'REMOVED';
    post.deletedAt = new Date();
    await this.postRepository.save(post);
    return { deleted: true, postId };
  }

  async likePost(userId: string, userDisplayName: string, postId: string) {
    const post = await this.loadAccessiblePost(userId, postId);

    const existing = await this.postLikeRepository.findOne({
      where: { postId: post.id, userId },
    });

    if (!existing) {
      await this.postLikeRepository.save(
        this.postLikeRepository.create({ postId: post.id, userId }),
      );

      if (post.userId !== userId) {
        await this.notificationsService.createNotification({
          userId: post.userId,
          type: 'POST_LIKED',
          title: 'Lượt thích mới',
          body: `${userDisplayName} đã thích bài viết của bạn.`,
          referenceType: 'POST',
          referenceId: post.id,
        });
      }
    }

    const likeCount = await this.postLikeRepository.count({
      where: { postId: post.id },
    });
    return { liked: true, postId: post.id, likeCount };
  }

  async unlikePost(userId: string, postId: string) {
    await this.postLikeRepository.delete({ postId, userId });
    const likeCount = await this.postLikeRepository.count({ where: { postId } });
    return { liked: false, postId, likeCount };
  }

  async listComments(viewerId: string, postId: string, query: ListCommentsQueryDto) {
    await this.loadAccessiblePost(viewerId, postId);
    const limit = query.limit ?? 30;

    const comments = await this.commentRepository
      .createQueryBuilder('comment')
      .innerJoinAndSelect('comment.author', 'author')
      .where('comment.post_id = :postId', { postId })
      .andWhere('comment.status = :active', { active: 'ACTIVE' })
      .andWhere('author.status = :authorActive', { authorActive: 'ACTIVE' })
      .andWhere('author.deleted_at IS NULL')
      .andWhere(
        `NOT EXISTS (
          SELECT 1 FROM blocks b
          WHERE (b.blocker_user_id = :viewerId AND b.blocked_user_id = comment.user_id)
             OR (b.blocker_user_id = comment.user_id AND b.blocked_user_id = :viewerId)
        )`,
        { viewerId },
      )
      .orderBy('comment.createdAt', 'ASC')
      .take(limit)
      .getMany();

    return comments.map((c) => ({
      id: c.id,
      postId: c.postId,
      parentCommentId: c.parentCommentId,
      content: c.content,
      createdAt: c.createdAt,
      author: {
        id: c.author.id,
        displayName: c.author.displayName,
        avatarUrl: c.author.avatarUrl,
      },
    }));
  }

  async createComment(
    userId: string,
    userDisplayName: string,
    postId: string,
    dto: CreateCommentDto,
  ) {
    const post = await this.loadAccessiblePost(userId, postId);

    if (dto.parentCommentId) {
      const parent = await this.commentRepository.findOne({
        where: { id: dto.parentCommentId, postId: post.id, status: 'ACTIVE' },
      });
      if (!parent) {
        throw new NotFoundException({
          code: 'NOT_FOUND',
          message: 'Không tìm thấy bình luận gốc',
        });
      }
    }

    const saved = await this.commentRepository.save(
      this.commentRepository.create({
        postId: post.id,
        userId,
        parentCommentId: dto.parentCommentId ?? null,
        content: dto.content.trim(),
        status: 'ACTIVE',
      }),
    );

    if (post.userId !== userId) {
      await this.notificationsService.createNotification({
        userId: post.userId,
        type: 'POST_COMMENTED',
        title: 'Bình luận mới',
        body: `${userDisplayName} đã bình luận về bài viết của bạn.`,
        referenceType: 'POST',
        referenceId: post.id,
      });
    }

    return {
      id: saved.id,
      postId: saved.postId,
      parentCommentId: saved.parentCommentId,
      content: saved.content,
      createdAt: saved.createdAt,
    };
  }

  async followUser(
    followerUserId: string,
    followerDisplayName: string,
    targetUserId: string,
  ) {
    if (followerUserId === targetUserId) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Không thể tự theo dõi chính mình',
      });
    }

    const target = await this.userRepository.findOne({
      where: { id: targetUserId, status: 'ACTIVE', deletedAt: IsNull() },
    });
    if (!target) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy người dùng',
      });
    }

    if (await this.isBlockedBetween(followerUserId, targetUserId)) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'Không thể theo dõi người dùng này',
      });
    }

    const existing = await this.followRepository.findOne({
      where: { followerUserId, followingUserId: targetUserId },
    });

    if (!existing) {
      await this.followRepository.save(
        this.followRepository.create({
          followerUserId,
          followingUserId: targetUserId,
        }),
      );

      await this.notificationsService.createNotification({
        userId: targetUserId,
        type: 'NEW_FOLLOWER',
        title: 'Người theo dõi mới',
        body: `${followerDisplayName} đã bắt đầu theo dõi bạn.`,
        referenceType: 'USER',
        referenceId: followerUserId,
      });
    }

    return { following: true, targetUserId };
  }

  async unfollowUser(followerUserId: string, targetUserId: string) {
    await this.followRepository.delete({
      followerUserId,
      followingUserId: targetUserId,
    });
    return { following: false, targetUserId };
  }

  async blockUser(blockerUserId: string, blockedUserId: string) {
    if (blockerUserId === blockedUserId) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Không thể tự chặn chính mình',
      });
    }

    await this.dataSource.transaction(async (manager) => {
      const existing = await manager.findOne(Block, {
        where: { blockerUserId, blockedUserId },
      });
      if (!existing) {
        await manager.save(
          manager.create(Block, { blockerUserId, blockedUserId }),
        );
      }

      // Immediately sever follows in both directions
      await manager.delete(UserFollow, {
        followerUserId: blockerUserId,
        followingUserId: blockedUserId,
      });
      await manager.delete(UserFollow, {
        followerUserId: blockedUserId,
        followingUserId: blockerUserId,
      });
    });

    return { blocked: true, blockedUserId };
  }

  async unblockUser(blockerUserId: string, blockedUserId: string) {
    await this.blockRepository.delete({ blockerUserId, blockedUserId });
    return { blocked: false, blockedUserId };
  }

  async createReport(reporterUserId: string, dto: CreateReportDto) {
    const exists = await this.verifyPolymorphicTargetExists(
      dto.targetType,
      dto.targetId,
    );

    if (!exists) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy đối tượng cần báo cáo',
      });
    }

    const report = await this.reportRepository.save(
      this.reportRepository.create({
        reporterUserId,
        targetType: dto.targetType,
        targetId: dto.targetId,
        reason: dto.reason.trim(),
        description: dto.description?.trim() ?? null,
        status: 'PENDING',
      }),
    );

    return {
      id: report.id,
      status: report.status,
      createdAt: report.createdAt,
    };
  }

  async isBlockedBetween(userA: string, userB: string): Promise<boolean> {
    if (userA === userB) return false;
    const count = await this.blockRepository.count({
      where: [
        { blockerUserId: userA, blockedUserId: userB },
        { blockerUserId: userB, blockedUserId: userA },
      ],
    });
    return count > 0;
  }

  private async loadAccessiblePost(viewerId: string, postId: string): Promise<Post> {
    const post = await this.postRepository.findOne({
      where: { id: postId, status: 'ACTIVE', deletedAt: IsNull() },
      relations: { author: true },
    });
    if (!post || !post.author || post.author.status !== 'ACTIVE' || post.author.deletedAt) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Không tìm thấy bài viết',
      });
    }
    await this.assertCanViewPost(viewerId, post);
    return post;
  }

  private async assertCanViewPost(viewerId: string, post: Post): Promise<void> {
    if (post.userId === viewerId) return;

    if (await this.isBlockedBetween(viewerId, post.userId)) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'Bạn không thể tương tác với nội dung này',
      });
    }

    if (post.visibility === 'PRIVATE') {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'Bài viết này đang ở chế độ riêng tư',
      });
    }

    if (post.visibility === 'FOLLOWERS') {
      const follows = await this.followRepository.findOne({
        where: { followerUserId: viewerId, followingUserId: post.userId },
      });
      if (!follows) {
        throw new ForbiddenException({
          code: 'FORBIDDEN',
          message: 'Bài viết chỉ dành cho người theo dõi tác giả',
        });
      }
    }
  }

  private async verifyPolymorphicTargetExists(
    targetType: ReportTargetType,
    targetId: string,
  ): Promise<boolean> {
    const tableByType: Record<ReportTargetType, string> = {
      USER: 'users',
      POST: 'posts',
      COMMENT: 'comments',
      POSE: 'yoga_poses',
      LESSON: 'lessons',
      STUDIO: 'studios',
    };

    const table = tableByType[targetType];
    const rows: Array<{ id: string }> = await this.dataSource.query(
      `SELECT "id" FROM "${table}" WHERE "id" = $1 LIMIT 1;`,
      [targetId],
    );
    return rows.length > 0;
  }

  private async enrichPosts(posts: Post[], viewerId: string) {
    if (posts.length === 0) return [];
    const postIds = posts.map((p) => p.id);

    const [likeCountsRaw, commentCountsRaw, myLikes] = await Promise.all([
      this.postLikeRepository
        .createQueryBuilder('pl')
        .select('pl.post_id', 'postId')
        .addSelect('COUNT(*)', 'cnt')
        .where('pl.post_id IN (:...postIds)', { postIds })
        .groupBy('pl.post_id')
        .getRawMany<{ postId: string; cnt: string }>(),
      this.commentRepository
        .createQueryBuilder('c')
        .select('c.post_id', 'postId')
        .addSelect('COUNT(*)', 'cnt')
        .where('c.post_id IN (:...postIds)', { postIds })
        .andWhere('c.status = :active', { active: 'ACTIVE' })
        .groupBy('c.post_id')
        .getRawMany<{ postId: string; cnt: string }>(),
      this.postLikeRepository.find({
        where: { postId: In(postIds), userId: viewerId },
      }),
    ]);

    const likeMap = new Map(likeCountsRaw.map((r) => [r.postId, Number(r.cnt)]));
    const commentMap = new Map(
      commentCountsRaw.map((r) => [r.postId, Number(r.cnt)]),
    );
    const likedSet = new Set(myLikes.map((l) => l.postId));

    return posts.map((post) => {
      const sortedMedia = [...(post.media ?? [])].sort(
        (a, b) => a.sortOrder - b.sortOrder,
      );
      return {
        id: post.id,
        content: post.content,
        visibility: post.visibility,
        // Explicitly distinguish UGC from editorially verified learning library
        isCommunityContent: true,
        author: {
          id: post.author.id,
          displayName: post.author.displayName,
          avatarUrl: post.author.avatarUrl,
        },
        media: sortedMedia.map((m) => ({
          id: m.id,
          mediaType: m.mediaType,
          url: this.mediaService.resolvePublicUrl(m.storageKey),
          thumbnailUrl: this.mediaService.resolvePublicUrl(m.thumbnailKey),
        })),
        likeCount: likeMap.get(post.id) ?? 0,
        commentCount: commentMap.get(post.id) ?? 0,
        likedByMe: likedSet.has(post.id),
        isMine: post.userId === viewerId,
        createdAt: post.createdAt,
      };
    });
  }

  encodeCursor(payload: FeedCursorPayload): string {
    return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  }

  decodeCursor(cursor: string): FeedCursorPayload {
    try {
      const parsed = JSON.parse(
        Buffer.from(cursor, 'base64url').toString('utf8'),
      ) as Partial<FeedCursorPayload>;
      if (
        !parsed.createdAt ||
        !parsed.id ||
        !UUID_REGEX.test(parsed.id) ||
        Number.isNaN(Date.parse(parsed.createdAt))
      ) {
        throw new Error('Malformed cursor');
      }
      return { createdAt: parsed.createdAt, id: parsed.id };
    } catch {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Cursor bảng tin không hợp lệ',
      });
    }
  }
}
