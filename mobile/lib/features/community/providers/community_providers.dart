import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/community_repository.dart';
import '../models/community_models.dart';

class FeedScopeNotifier extends Notifier<String> {
  @override
  String build() => 'all';

  void setScope(String scope) => state = scope;
}

final feedScopeProvider = NotifierProvider<FeedScopeNotifier, String>(
  FeedScopeNotifier.new,
);

final communityFeedProvider =
    FutureProvider<List<CommunityPostModel>>((ref) {
  final scope = ref.watch(feedScopeProvider);
  return ref.watch(communityRepositoryProvider).fetchFeed(scope: scope);
});

final postCommentsProvider =
    FutureProvider.family<List<PostCommentModel>, String>((ref, postId) {
  return ref.watch(communityRepositoryProvider).fetchComments(postId);
});

final notificationsProvider =
    FutureProvider<List<AppNotificationModel>>((ref) {
  return ref.watch(communityRepositoryProvider).fetchNotifications();
});
