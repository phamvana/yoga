import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/learning_repository.dart';
import '../models/learning_models.dart';

final learningProgramsProvider =
    FutureProvider<List<LearningProgramSummary>>((ref) {
  return ref.watch(learningRepositoryProvider).fetchPrograms();
});

final learningProgramDetailProvider =
    FutureProvider.family<LearningProgramDetail, String>((ref, idOrSlug) {
  return ref.watch(learningRepositoryProvider).fetchProgramDetail(idOrSlug);
});

final lessonDetailProvider =
    FutureProvider.family<LessonDetailModel, String>((ref, lessonId) {
  return ref.watch(learningRepositoryProvider).fetchLessonDetail(lessonId);
});

final practiceLogsProvider = FutureProvider<List<PracticeLogModel>>((ref) {
  return ref.watch(learningRepositoryProvider).fetchPracticeLogs();
});

final practiceSummaryProvider = FutureProvider<PracticeLogSummaryModel>((ref) {
  return ref.watch(learningRepositoryProvider).fetchPracticeSummary();
});
