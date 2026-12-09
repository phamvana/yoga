import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../models/yoga_models.dart';

class YogaRepository {
  YogaRepository(this._dio);

  final Dio _dio;

  Future<List<YogaCategoryModel>> fetchCategories() async {
    final res = await _dio.get<Map<String, dynamic>>('/yoga/categories');
    final list = (res.data!['data'] as List).cast<Map<String, dynamic>>();
    return list.map(YogaCategoryModel.fromJson).toList();
  }

  Future<List<YogaStyleModel>> fetchStyles() async {
    final res = await _dio.get<Map<String, dynamic>>('/yoga/styles');
    final list = (res.data!['data'] as List).cast<Map<String, dynamic>>();
    return list.map(YogaStyleModel.fromJson).toList();
  }

  Future<PagedPosesResult> fetchPoses({
    String? query,
    String? difficulty,
    String? category,
    String? style,
    String? cursor,
    int limit = 20,
  }) async {
    final res = await _dio.get<Map<String, dynamic>>(
      '/yoga/poses',
      queryParameters: {
        if (query != null && query.trim().isNotEmpty) 'q': query.trim(),
        if (difficulty != null) 'difficulty': difficulty,
        if (category != null) 'category': category,
        if (style != null) 'style': style,
        if (cursor != null) 'cursor': cursor,
        'limit': limit,
      },
    );
    final data = res.data!['data'] as Map<String, dynamic>;
    final items = ((data['items'] as List?) ?? const [])
        .cast<Map<String, dynamic>>()
        .map(YogaPoseSummaryModel.fromJson)
        .toList();

    return PagedPosesResult(
      items: items,
      hasMore: (data['hasMore'] as bool?) ?? false,
      nextCursor: data['nextCursor'] as String?,
    );
  }

  Future<YogaPoseDetailModel> fetchPoseDetail(String idOrSlug) async {
    final res = await _dio.get<Map<String, dynamic>>('/yoga/poses/$idOrSlug');
    final data = res.data!['data'] as Map<String, dynamic>;
    return YogaPoseDetailModel.fromJson(data);
  }

  Future<void> savePose(String poseId) async {
    await _dio.put<void>('/users/me/saved-poses/$poseId');
  }

  Future<void> unsavePose(String poseId) async {
    await _dio.delete<void>('/users/me/saved-poses/$poseId');
  }
}

final yogaRepositoryProvider = Provider<YogaRepository>((ref) {
  return YogaRepository(ref.watch(apiClientProvider));
});
