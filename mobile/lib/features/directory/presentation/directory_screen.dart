import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../providers/directory_providers.dart';

const List<String> _featuredCities = ['TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng'];

class DirectoryScreen extends ConsumerWidget {
  const DirectoryScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final selectedCity = ref.watch(directoryCityFilterProvider);
    final teachersAsync = ref.watch(teachersListProvider);
    final studiosAsync = ref.watch(studiosListProvider);
    final theme = Theme.of(context);

    return DefaultTabController(
      length: 2,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Giáo viên & Phòng tập'),
          bottom: const TabBar(
            tabs: [
              Tab(icon: Icon(Icons.school_outlined), text: 'Giáo viên'),
              Tab(icon: Icon(Icons.location_city_outlined), text: 'Phòng tập'),
            ],
          ),
        ),
        body: Column(
          children: [
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
              child: Row(
                children: [
                  ChoiceChip(
                    label: const Text('Tất cả khu vực'),
                    selected: selectedCity == null,
                    onSelected: (_) => ref
                        .read(directoryCityFilterProvider.notifier)
                        .select(null),
                  ),
                  const SizedBox(width: 8),
                  ..._featuredCities.map(
                    (city) => Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: ChoiceChip(
                        label: Text(city),
                        selected: selectedCity == city,
                        onSelected: (_) => ref
                            .read(directoryCityFilterProvider.notifier)
                            .select(city),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              child: TabBarView(
                children: [
                  // Tab 1: Giáo viên
                  teachersAsync.when(
                    data: (teachers) {
                      if (teachers.isEmpty) {
                        return const Center(
                          child: Text('Chưa có giáo viên nào ở khu vực này.'),
                        );
                      }
                      return ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: teachers.length,
                        itemBuilder: (_, i) {
                          final t = teachers[i];
                          return Padding(
                            padding: const EdgeInsets.only(bottom: 10),
                            child: Card(
                              child: ListTile(
                                contentPadding: const EdgeInsets.all(14),
                                leading: const CircleAvatar(
                                  child: Icon(Icons.self_improvement),
                                ),
                                title: Row(
                                  children: [
                                    Flexible(
                                      child: Text(
                                        t.displayName,
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                    ),
                                    if (t.isVerifiedBadge) ...[
                                      const SizedBox(width: 6),
                                      Icon(
                                        Icons.verified,
                                        size: 18,
                                        color: theme.colorScheme.primary,
                                      ),
                                    ],
                                  ],
                                ),
                                subtitle: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    if (t.city != null || t.experienceYears != null)
                                      Text(
                                        [
                                          if (t.city != null) t.city!,
                                          if (t.experienceYears != null)
                                            '${t.experienceYears} năm kinh nghiệm',
                                        ].join(' • '),
                                      ),
                                    if (t.introduction != null) ...[
                                      const SizedBox(height: 4),
                                      Text(
                                        t.introduction!,
                                        maxLines: 2,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                    ],
                                  ],
                                ),
                              ),
                            ),
                          );
                        },
                      );
                    },
                    loading: () => const Center(child: CircularProgressIndicator()),
                    error: (error, stackTrace) => const Center(
                      child: Text('Không tải được danh sách giáo viên.'),
                    ),
                  ),

                  // Tab 2: Phòng tập
                  studiosAsync.when(
                    data: (studios) {
                      if (studios.isEmpty) {
                        return const Center(
                          child: Text('Chưa có phòng tập đã xác minh ở khu vực này.'),
                        );
                      }
                      return ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: studios.length,
                        itemBuilder: (_, i) {
                          final s = studios[i];
                          return Padding(
                            padding: const EdgeInsets.only(bottom: 10),
                            child: Card(
                              child: ListTile(
                                contentPadding: const EdgeInsets.all(14),
                                leading: const CircleAvatar(
                                  child: Icon(Icons.storefront_outlined),
                                ),
                                title: Row(
                                  children: [
                                    Flexible(
                                      child: Text(
                                        s.name,
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                    ),
                                    if (s.isVerified) ...[
                                      const SizedBox(width: 6),
                                      Icon(
                                        Icons.verified,
                                        size: 18,
                                        color: theme.colorScheme.primary,
                                      ),
                                    ],
                                  ],
                                ),
                                subtitle: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    if (s.address != null || s.city != null)
                                      Text(
                                        [
                                          if (s.address != null) s.address!,
                                          if (s.city != null) s.city!,
                                        ].join(', '),
                                      ),
                                    if (s.phone != null) ...[
                                      const SizedBox(height: 4),
                                      Text('Liên hệ: ${s.phone}'),
                                    ],
                                  ],
                                ),
                              ),
                            ),
                          );
                        },
                      );
                    },
                    loading: () => const Center(child: CircularProgressIndicator()),
                    error: (error, stackTrace) => const Center(
                      child: Text('Không tải được danh sách phòng tập.'),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
