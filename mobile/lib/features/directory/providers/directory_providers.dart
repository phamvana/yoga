import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/directory_repository.dart';
import '../models/directory_models.dart';

class CityFilterNotifier extends Notifier<String?> {
  @override
  String? build() => null;

  void select(String? city) => state = city;
}

final directoryCityFilterProvider =
    NotifierProvider<CityFilterNotifier, String?>(CityFilterNotifier.new);

final teachersListProvider =
    FutureProvider<List<TeacherSummaryModel>>((ref) {
  final city = ref.watch(directoryCityFilterProvider);
  return ref.watch(directoryRepositoryProvider).fetchTeachers(city: city);
});

final studiosListProvider = FutureProvider<List<StudioSummaryModel>>((ref) {
  final city = ref.watch(directoryCityFilterProvider);
  return ref.watch(directoryRepositoryProvider).fetchStudios(city: city);
});
