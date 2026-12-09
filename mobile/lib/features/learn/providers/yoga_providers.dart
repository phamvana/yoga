import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/yoga_repository.dart';
import '../models/yoga_models.dart';

class YogaFilterState {
  const YogaFilterState({
    this.query = '',
    this.difficulty,
    this.categorySlug,
    this.styleSlug,
  });

  final String query;
  final String? difficulty;
  final String? categorySlug;
  final String? styleSlug;

  YogaFilterState copyWith({
    String? query,
    String? difficulty,
    bool clearDifficulty = false,
    String? categorySlug,
    bool clearCategory = false,
    String? styleSlug,
    bool clearStyle = false,
  }) {
    return YogaFilterState(
      query: query ?? this.query,
      difficulty: clearDifficulty ? null : (difficulty ?? this.difficulty),
      categorySlug: clearCategory ? null : (categorySlug ?? this.categorySlug),
      styleSlug: clearStyle ? null : (styleSlug ?? this.styleSlug),
    );
  }
}

class YogaFilterNotifier extends Notifier<YogaFilterState> {
  @override
  YogaFilterState build() => const YogaFilterState();

  void setQuery(String value) => state = state.copyWith(query: value);

  void toggleDifficulty(String level) {
    if (state.difficulty == level) {
      state = state.copyWith(clearDifficulty: true);
    } else {
      state = state.copyWith(difficulty: level);
    }
  }

  void toggleCategory(String slug) {
    if (state.categorySlug == slug) {
      state = state.copyWith(clearCategory: true);
    } else {
      state = state.copyWith(categorySlug: slug);
    }
  }

  void toggleStyle(String slug) {
    if (state.styleSlug == slug) {
      state = state.copyWith(clearStyle: true);
    } else {
      state = state.copyWith(styleSlug: slug);
    }
  }

  void reset() => state = const YogaFilterState();
}

final yogaFilterProvider =
    NotifierProvider<YogaFilterNotifier, YogaFilterState>(
  YogaFilterNotifier.new,
);

final yogaCategoriesProvider = FutureProvider<List<YogaCategoryModel>>((ref) {
  return ref.watch(yogaRepositoryProvider).fetchCategories();
});

final yogaStylesProvider = FutureProvider<List<YogaStyleModel>>((ref) {
  return ref.watch(yogaRepositoryProvider).fetchStyles();
});

final yogaPosesProvider = FutureProvider<PagedPosesResult>((ref) {
  final filter = ref.watch(yogaFilterProvider);
  return ref.watch(yogaRepositoryProvider).fetchPoses(
        query: filter.query,
        difficulty: filter.difficulty,
        category: filter.categorySlug,
        style: filter.styleSlug,
      );
});

final yogaPoseDetailProvider =
    FutureProvider.family<YogaPoseDetailModel, String>((ref, idOrSlug) {
  return ref.watch(yogaRepositoryProvider).fetchPoseDetail(idOrSlug);
});

class SavedPoseIdsNotifier extends Notifier<Set<String>> {
  @override
  Set<String> build() => <String>{};

  Future<void> toggle(String poseId) async {
    final repo = ref.read(yogaRepositoryProvider);
    final isSaved = state.contains(poseId);
    if (isSaved) {
      await repo.unsavePose(poseId);
      state = {...state}..remove(poseId);
    } else {
      await repo.savePose(poseId);
      state = {...state, poseId};
    }
  }
}

final savedPoseIdsProvider =
    NotifierProvider<SavedPoseIdsNotifier, Set<String>>(
  SavedPoseIdsNotifier.new,
);
