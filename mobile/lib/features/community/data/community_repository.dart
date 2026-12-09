import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../models/community_models.dart';

class CommunityRepository {
  CommunityRepository(this._dio);

  final Dio _dio;

  Future<List<CommunityPostModel>> fetchFeed({String scope = 'all'}) async {
    final res = await _dio.get<Map<String, dynamic>>(
      '/feed',
      queryParameters: {'scope': scope, 'limit': 20},
    );
    final data = res.data!['data'] as Map<String, dynamic>;
    return ((data['items'] as List?) ?? const [])
        .cast<Map<String, dynamic>>()
        .map(CommunityPostModel.fromJson)
        .toList();
  }

  Future<void> createPost({
    required String content,
    required String visibility,
  }) async {
    await _dio.post<void>(
      '/posts',
      data: {
        'content': content.trim(),
        'visibility': visibility,
      },
    );
  }

  Future<void> deletePost(String postId) async {
    await _dio.delete<void>('/posts/$postId');
  }

  Future<void> toggleLike(String postId, {required bool currentlyLiked}) async {
    if (currentlyLiked) {
      await _dio.delete<void>('/posts/$postId/likes');
    } else {
      await _dio.post<void>('/posts/$postId/likes');
    }
  }

  Future<List<PostCommentModel>> fetchComments(String postId) async {
    final res = await _dio.get<Map<String, dynamic>>('/posts/$postId/comments');
    return ((res.data!['data'] as List?) ?? const [])
        .cast<Map<String, dynamic>>()
        .map(PostCommentModel.fromJson)
        .toList();
  }

  Future<void> createComment(String postId, String content) async {
    await _dio.post<void>(
      '/posts/$postId/comments',
      data: {'content': content.trim()},
    );
  }

  Future<void> blockUser(String targetUserId) async {
    await _dio.post<void>('/users/$targetUserId/block');
  }

  Future<void> reportTarget({
    required String targetType,
    required String targetId,
    required String reason,
  }) async {
    await _dio.post<void>(
      '/reports',
      data: {
        'targetType': targetType,
        'targetId': targetId,
        'reason': reason,
      },
    );
  }

  Future<List<AppNotificationModel>> fetchNotifications() async {
    final res = await _dio.get<Map<String, dynamic>>('/notifications');
    final data = res.data!['data'] as Map<String, dynamic>;
    return ((data['items'] as List?) ?? const [])
        .cast<Map<String, dynamic>>()
        .map(AppNotificationModel.fromJson)
        .toList();
  }

  Future<void> markAllNotificationsRead() async {
    await _dio.post<void>('/notifications/read-all');
  }
}

final communityRepositoryProvider = Provider<CommunityRepository>((ref) {
  return CommunityRepository(ref.watch(apiClientProvider));
});
