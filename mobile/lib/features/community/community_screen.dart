import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'data/community_repository.dart';
import 'models/community_models.dart';
import 'providers/community_providers.dart';

class CommunityScreen extends ConsumerWidget {
  const CommunityScreen({super.key});

  Future<void> _openCreatePostSheet(BuildContext context, WidgetRef ref) async {
    final controller = TextEditingController();
    String visibility = 'PUBLIC';

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setModalState) => Padding(
          padding: EdgeInsets.fromLTRB(
            20,
            20,
            20,
            MediaQuery.of(ctx).viewInsets.bottom + 20,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Chia sẻ cùng cộng đồng Yoga',
                style: Theme.of(ctx).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: controller,
                maxLines: 4,
                decoration: const InputDecoration(
                  hintText: 'Hôm nay bạn tập bài nào? Chia sẻ cảm nhận nhé...',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 10),
              const Text('Quyền riêng tư'),
              const SizedBox(height: 6),
              SegmentedButton<String>(
                segments: const [
                  ButtonSegment(value: 'PUBLIC', label: Text('Công khai')),
                  ButtonSegment(value: 'FOLLOWERS', label: Text('Theo dõi')),
                  ButtonSegment(value: 'PRIVATE', label: Text('Riêng tư')),
                ],
                selected: {visibility},
                onSelectionChanged: (set) =>
                    setModalState(() => visibility = set.first),
              ),
              const SizedBox(height: 14),
              SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: () async {
                    if (controller.text.trim().isEmpty) return;
                    try {
                      await ref.read(communityRepositoryProvider).createPost(
                            content: controller.text,
                            visibility: visibility,
                          );
                      ref.invalidate(communityFeedProvider);
                      if (ctx.mounted) Navigator.of(ctx).pop();
                    } catch (_) {
                      if (ctx.mounted) {
                        ScaffoldMessenger.of(ctx).showSnackBar(
                          const SnackBar(
                            content: Text('Vui lòng đăng nhập để đăng bài cộng đồng.'),
                          ),
                        );
                      }
                    }
                  },
                  child: const Text('Đăng bài'),
                ),
              ),
            ],
          ),
        ),
      ),
    );
    controller.dispose();
  }

  Future<void> _openCommentsSheet(
    BuildContext context,
    WidgetRef ref,
    CommunityPostModel post,
  ) async {
    final commentController = TextEditingController();
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => Consumer(
        builder: (ctx, modalRef, _) {
          final commentsAsync = modalRef.watch(postCommentsProvider(post.id));
          return Padding(
            padding: EdgeInsets.fromLTRB(
              16,
              16,
              16,
              MediaQuery.of(ctx).viewInsets.bottom + 16,
            ),
            child: SizedBox(
              height: 360,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Bình luận (${post.commentCount})',
                    style: Theme.of(ctx).textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                  ),
                  const SizedBox(height: 8),
                  Expanded(
                    child: commentsAsync.when(
                      data: (comments) {
                        if (comments.isEmpty) {
                          return const Center(
                            child: Text('Chưa có bình luận nào. Hãy là người đầu tiên!'),
                          );
                        }
                        return ListView.builder(
                          itemCount: comments.length,
                          itemBuilder: (_, i) {
                            final c = comments[i];
                            return ListTile(
                              dense: true,
                              title: Text(
                                c.authorName,
                                style: const TextStyle(fontWeight: FontWeight.w600),
                              ),
                              subtitle: Text(c.content),
                            );
                          },
                        );
                      },
                      loading: () => const Center(child: CircularProgressIndicator()),
                      error: (error, stackTrace) => const Center(
                        child: Text('Không tải được bình luận.'),
                      ),
                    ),
                  ),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: commentController,
                          decoration: const InputDecoration(
                            hintText: 'Viết bình luận...',
                            isDense: true,
                            border: OutlineInputBorder(),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      IconButton.filled(
                        onPressed: () async {
                          if (commentController.text.trim().isEmpty) return;
                          await ref
                              .read(communityRepositoryProvider)
                              .createComment(post.id, commentController.text);
                          commentController.clear();
                          modalRef.invalidate(postCommentsProvider(post.id));
                          ref.invalidate(communityFeedProvider);
                        },
                        icon: const Icon(Icons.send),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
    commentController.dispose();
  }

  Future<void> _openNotificationsSheet(BuildContext context, WidgetRef ref) async {
    await showModalBottomSheet<void>(
      context: context,
      builder: (ctx) => Consumer(
        builder: (ctx, modalRef, _) {
          final notifAsync = modalRef.watch(notificationsProvider);
          return Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Text(
                      'Thông báo',
                      style: Theme.of(ctx).textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                    ),
                    const Spacer(),
                    TextButton(
                      onPressed: () async {
                        await ref
                            .read(communityRepositoryProvider)
                            .markAllNotificationsRead();
                        modalRef.invalidate(notificationsProvider);
                      },
                      child: const Text('Đọc tất cả'),
                    ),
                  ],
                ),
                Expanded(
                  child: notifAsync.when(
                    data: (items) {
                      if (items.isEmpty) {
                        return const Center(child: Text('Chưa có thông báo mới.'));
                      }
                      return ListView.builder(
                        itemCount: items.length,
                        itemBuilder: (_, i) {
                          final n = items[i];
                          return ListTile(
                            leading: Icon(
                              n.isRead
                                  ? Icons.notifications_none
                                  : Icons.notifications_active,
                            ),
                            title: Text(n.title),
                            subtitle: Text(n.body),
                          );
                        },
                      );
                    },
                    loading: () => const Center(child: CircularProgressIndicator()),
                    error: (error, stackTrace) => const Center(
                      child: Text('Vui lòng đăng nhập để xem thông báo.'),
                    ),
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final scope = ref.watch(feedScopeProvider);
    final feedAsync = ref.watch(communityFeedProvider);
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Cộng đồng'),
        actions: [
          IconButton(
            tooltip: 'Giáo viên & Phòng tập',
            onPressed: () => context.push('/directory'),
            icon: const Icon(Icons.storefront_outlined),
          ),
          IconButton(
            tooltip: 'Thông báo',
            onPressed: () => _openNotificationsSheet(context, ref),
            icon: const Icon(Icons.notifications_outlined),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _openCreatePostSheet(context, ref),
        icon: const Icon(Icons.edit_outlined),
        label: const Text('Đăng bài'),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 96),
        children: [
          SegmentedButton<String>(
            segments: const [
              ButtonSegment(value: 'all', label: Text('Tất cả')),
              ButtonSegment(value: 'following', label: Text('Đang theo dõi')),
            ],
            selected: {scope},
            onSelectionChanged: (set) =>
                ref.read(feedScopeProvider.notifier).setScope(set.first),
          ),
          const SizedBox(height: 12),
          Card(
            color: theme.colorScheme.surfaceContainerLowest,
            child: const Padding(
              padding: EdgeInsets.all(12),
              child: Row(
                children: [
                  Icon(Icons.info_outline, size: 18),
                  SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Chia sẻ từ cộng đồng — không thay thế hướng dẫn chuyên môn đã kiểm duyệt.',
                      style: TextStyle(fontSize: 12),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          feedAsync.when(
            data: (posts) {
              if (posts.isEmpty) {
                return const Card(
                  child: Padding(
                    padding: EdgeInsets.all(24),
                    child: Text(
                      'Chưa có bài viết nào trong bảng tin. Hãy chia sẻ buổi tập hôm nay của bạn!',
                      textAlign: TextAlign.center,
                    ),
                  ),
                );
              }

              return Column(
                children: posts.map((post) {
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: Card(
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                const CircleAvatar(
                                  radius: 18,
                                  child: Icon(Icons.person_outline, size: 20),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Text(
                                    post.authorName,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ),
                                PopupMenuButton<String>(
                                  onSelected: (action) async {
                                    final repo =
                                        ref.read(communityRepositoryProvider);
                                    if (action == 'delete') {
                                      await repo.deletePost(post.id);
                                      ref.invalidate(communityFeedProvider);
                                    } else if (action == 'report') {
                                      await repo.reportTarget(
                                        targetType: 'POST',
                                        targetId: post.id,
                                        reason: 'INAPPROPRIATE_CONTENT',
                                      );
                                      if (context.mounted) {
                                        ScaffoldMessenger.of(context)
                                            .showSnackBar(
                                          const SnackBar(
                                            content: Text('Đã gửi báo cáo vi phạm để kiểm duyệt.'),
                                          ),
                                        );
                                      }
                                    } else if (action == 'block') {
                                      await repo.blockUser(post.authorId);
                                      ref.invalidate(communityFeedProvider);
                                    }
                                  },
                                  itemBuilder: (_) => [
                                    if (post.isMine)
                                      const PopupMenuItem(
                                        value: 'delete',
                                        child: Text('Xóa bài viết'),
                                      ),
                                    if (!post.isMine) ...[
                                      const PopupMenuItem(
                                        value: 'report',
                                        child: Text('Báo cáo vi phạm'),
                                      ),
                                      const PopupMenuItem(
                                        value: 'block',
                                        child: Text('Chặn người dùng này'),
                                      ),
                                    ],
                                  ],
                                ),
                              ],
                            ),
                            const SizedBox(height: 10),
                            Text(post.content),
                            const SizedBox(height: 12),
                            Row(
                              children: [
                                TextButton.icon(
                                  onPressed: () async {
                                    await ref
                                        .read(communityRepositoryProvider)
                                        .toggleLike(
                                          post.id,
                                          currentlyLiked: post.likedByMe,
                                        );
                                    ref.invalidate(communityFeedProvider);
                                  },
                                  icon: Icon(
                                    post.likedByMe
                                        ? Icons.favorite
                                        : Icons.favorite_border,
                                  ),
                                  label: Text('${post.likeCount}'),
                                ),
                                const SizedBox(width: 8),
                                TextButton.icon(
                                  onPressed: () =>
                                      _openCommentsSheet(context, ref, post),
                                  icon: const Icon(Icons.chat_bubble_outline),
                                  label: Text('${post.commentCount}'),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                }).toList(),
              );
            },
            loading: () => const Center(
              child: Padding(
                padding: EdgeInsets.all(24),
                child: CircularProgressIndicator(),
              ),
            ),
            error: (error, stackTrace) => Card(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  children: [
                    const Text(
                      'Đăng nhập để xem bảng tin và kết nối cùng cộng đồng Yoga.',
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 8),
                    FilledButton.tonal(
                      onPressed: () => ref.invalidate(communityFeedProvider),
                      child: const Text('Thử lại'),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
