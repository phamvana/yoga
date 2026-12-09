import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../models/learning_models.dart';

class LearningRepository {
  LearningRepository(this._dio);

  final Dio _dio;

  Future<List<LearningProgramSummary>> fetchPrograms() async {
    final res = await _dio.get<Map<String, dynamic>>('/learning/programs');
    final data = res.data!['data'] as Map<String, dynamic>;
    return ((data['items'] as List?) ?? const [])
        .cast<Map<String, dynamic>>()
        .map(LearningProgramSummary.fromJson)
        .toList();
  }

  Future<LearningProgramDetail> fetchProgramDetail(String idOrSlug) async {
    final res =
        await _dio.get<Map<String, dynamic>>('/learning/programs/$idOrSlug');
    return LearningProgramDetail.fromJson(
      res.data!['data'] as Map<String, dynamic>,
    );
  }

  Future<void> enrollProgram(String programId) async {
    await _dio.post<void>('/learning/programs/$programId/enroll');
  }

  Future<LessonDetailModel> fetchLessonDetail(String lessonId) async {
    final res =
        await _dio.get<Map<String, dynamic>>('/learning/lessons/$lessonId');
    return LessonDetailModel.fromJson(
      res.data!['data'] as Map<String, dynamic>,
    );
  }

  Future<void> updateLessonProgress({
    required String lessonId,
    required String status,
    int? progressPercent,
    int? lastPositionSeconds,
  }) async {
    await _dio.put<void>(
      '/learning/lessons/$lessonId/progress',
      data: {
        'status': status,
        if (progressPercent != null) 'progressPercent': progressPercent,
        if (lastPositionSeconds != null)
          'lastPositionSeconds': lastPositionSeconds,
      },
    );
  }

  Future<List<PracticeLogModel>> fetchPracticeLogs() async {
    final res = await _dio.get<Map<String, dynamic>>('/practice-logs');
    final data = res.data!['data'] as Map<String, dynamic>;
    return ((data['items'] as List?) ?? const [])
        .cast<Map<String, dynamic>>()
        .map(PracticeLogModel.fromJson)
        .toList();
  }

  Future<PracticeLogSummaryModel> fetchPracticeSummary() async {
    final res = await _dio.get<Map<String, dynamic>>('/practice-logs/summary');
    return PracticeLogSummaryModel.fromJson(
      res.data!['data'] as Map<String, dynamic>,
    );
  }

  Future<PracticeLogModel> createPracticeLog({
    required String practiceDate,
    required int durationMinutes,
    String? notes,
  }) async {
    final res = await _dio.post<Map<String, dynamic>>(
      '/practice-logs',
      data: {
        'practiceDate': practiceDate,
        'durationMinutes': durationMinutes,
        if (notes != null && notes.trim().isNotEmpty) 'notes': notes.trim(),
        'visibility': 'PRIVATE',
      },
    );
    return PracticeLogModel.fromJson(res.data!['data'] as Map<String, dynamic>);
  }
}

final learningRepositoryProvider = Provider<LearningRepository>((ref) {
  return LearningRepository(ref.watch(apiClientProvider));
});
