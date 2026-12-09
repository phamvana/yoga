import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../models/directory_models.dart';

class DirectoryRepository {
  DirectoryRepository(this._dio);

  final Dio _dio;

  Future<List<TeacherSummaryModel>> fetchTeachers({
    String? city,
    bool verifiedOnly = false,
  }) async {
    final res = await _dio.get<Map<String, dynamic>>(
      '/teachers',
      queryParameters: {
        if (city != null && city.isNotEmpty) 'city': city,
        if (verifiedOnly) 'verifiedOnly': 'true',
      },
    );
    return ((res.data!['data'] as List?) ?? const [])
        .cast<Map<String, dynamic>>()
        .map(TeacherSummaryModel.fromJson)
        .toList();
  }

  Future<List<StudioSummaryModel>> fetchStudios({String? city}) async {
    final res = await _dio.get<Map<String, dynamic>>(
      '/studios',
      queryParameters: {
        if (city != null && city.isNotEmpty) 'city': city,
      },
    );
    return ((res.data!['data'] as List?) ?? const [])
        .cast<Map<String, dynamic>>()
        .map(StudioSummaryModel.fromJson)
        .toList();
  }
}

final directoryRepositoryProvider = Provider<DirectoryRepository>((ref) {
  return DirectoryRepository(ref.watch(apiClientProvider));
});
