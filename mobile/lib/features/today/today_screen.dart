import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../auth/models/user_profile_model.dart';
import '../learning/providers/learning_providers.dart';

class TodayScreen extends ConsumerWidget {
  const TodayScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final programsAsync = ref.watch(learningProgramsProvider);
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Hôm nay')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => context.push('/practice-logs'),
        icon: const Icon(Icons.edit_calendar_outlined),
        label: const Text('Ghi nhật ký'),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Chào mừng đến với Yoga Community',
                    style: theme.textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 6),
                  const Text(
                    'Duy trì thói quen luyện tập nhẹ nhàng mỗi ngày theo lộ trình phù hợp với cơ thể bạn.',
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: ListTile(
              leading: const Icon(Icons.edit_calendar_outlined),
              title: const Text('Nhật ký luyện tập cá nhân'),
              subtitle: const Text('Mặc định riêng tư — theo dõi số buổi và thời lượng tuần'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push('/practice-logs'),
            ),
          ),
          const SizedBox(height: 20),
          Text(
            'Chương trình gợi ý cho bạn',
            style: theme.textTheme.titleMedium?.copyWith(
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 8),
          programsAsync.when(
            data: (programs) {
              if (programs.isEmpty) {
                return const Card(
                  child: Padding(
                    padding: EdgeInsets.all(16),
                    child: Text('Chưa có chương trình học nào được xuất bản.'),
                  ),
                );
              }
              return Column(
                children: programs.map((prog) {
                  final levelLabel =
                      yogaLevelLabels[prog.difficultyLevel] ?? prog.difficultyLevel;
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: Card(
                      child: ListTile(
                        contentPadding: const EdgeInsets.all(14),
                        leading: CircleAvatar(
                          backgroundColor:
                              theme.colorScheme.primary.withValues(alpha: 0.14),
                          child: Icon(
                            Icons.route_outlined,
                            color: theme.colorScheme.primary,
                          ),
                        ),
                        title: Text(
                          prog.title,
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        subtitle: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const SizedBox(height: 4),
                            Text(prog.summary),
                            const SizedBox(height: 6),
                            Text(
                              '$levelLabel • ${prog.estimatedDays} ngày • ${prog.lessonCount} bài học',
                              style: theme.textTheme.bodySmall,
                            ),
                          ],
                        ),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () => context.push('/learn/programs/${prog.slug}'),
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
                padding: const EdgeInsets.all(16),
                child: Column(
                  children: [
                    const Text('Không tải được danh sách chương trình.'),
                    const SizedBox(height: 8),
                    FilledButton.tonal(
                      onPressed: () => ref.invalidate(learningProgramsProvider),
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
