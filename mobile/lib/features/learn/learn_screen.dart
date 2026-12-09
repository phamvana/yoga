import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../auth/models/user_profile_model.dart';
import 'providers/yoga_providers.dart';

class LearnScreen extends ConsumerWidget {
  const LearnScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final filter = ref.watch(yogaFilterProvider);
    final categoriesAsync = ref.watch(yogaCategoriesProvider);
    final posesAsync = ref.watch(yogaPosesProvider);
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Học Yoga'),
        actions: [
          TextButton.icon(
            onPressed: () => context.push('/directory'),
            icon: const Icon(Icons.school_outlined, size: 18),
            label: const Text('Giáo viên'),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          TextField(
            decoration: InputDecoration(
              hintText: 'Tìm tư thế (tên Việt hoặc Sanskrit)...',
              prefixIcon: const Icon(Icons.search),
              filled: true,
              fillColor: theme.colorScheme.surfaceContainerLowest,
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(14),
                borderSide: BorderSide.none,
              ),
            ),
            onSubmitted: (value) =>
                ref.read(yogaFilterProvider.notifier).setQuery(value),
          ),
          const SizedBox(height: 12),

          // Bộ lọc trình độ
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: yogaLevelLabels.entries.map((entry) {
                final selected = filter.difficulty == entry.key;
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: FilterChip(
                    label: Text(entry.value),
                    selected: selected,
                    onSelected: (_) => ref
                        .read(yogaFilterProvider.notifier)
                        .toggleDifficulty(entry.key),
                  ),
                );
              }).toList(),
            ),
          ),
          const SizedBox(height: 8),

          // Danh mục tư thế
          categoriesAsync.when(
            data: (categories) => SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: categories.map((cat) {
                  final selected = filter.categorySlug == cat.slug;
                  return Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ChoiceChip(
                      label: Text(cat.nameVi),
                      selected: selected,
                      onSelected: (_) => ref
                          .read(yogaFilterProvider.notifier)
                          .toggleCategory(cat.slug),
                    ),
                  );
                }).toList(),
              ),
            ),
            loading: () => const LinearProgressIndicator(),
            error: (error, stackTrace) => const SizedBox.shrink(),
          ),
          const SizedBox(height: 16),

          // Danh sách tư thế Yoga đã duyệt
          posesAsync.when(
            data: (paged) {
              if (paged.items.isEmpty) {
                return Card(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      children: [
                        const Icon(Icons.spa_outlined, size: 40),
                        const SizedBox(height: 8),
                        const Text(
                          'Chưa tìm thấy tư thế phù hợp với bộ lọc hiện tại.',
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 8),
                        TextButton(
                          onPressed: () =>
                              ref.read(yogaFilterProvider.notifier).reset(),
                          child: const Text('Xóa bộ lọc'),
                        ),
                      ],
                    ),
                  ),
                );
              }

              return Column(
                children: paged.items.map((pose) {
                  final levelLabel =
                      yogaLevelLabels[pose.difficultyLevel] ?? pose.difficultyLevel;
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: Card(
                      child: ListTile(
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: 16,
                          vertical: 8,
                        ),
                        leading: CircleAvatar(
                          backgroundColor:
                              theme.colorScheme.primary.withValues(alpha: 0.12),
                          child: Icon(
                            Icons.self_improvement,
                            color: theme.colorScheme.primary,
                          ),
                        ),
                        title: Text(
                          pose.nameVi,
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        subtitle: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            if (pose.sanskritName != null)
                              Text(
                                pose.sanskritName!,
                                style: const TextStyle(fontStyle: FontStyle.italic),
                              ),
                            const SizedBox(height: 4),
                            Text(
                              pose.description,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                            ),
                            const SizedBox(height: 6),
                            Chip(
                              label: Text(levelLabel),
                              visualDensity: VisualDensity.compact,
                            ),
                          ],
                        ),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () => context.push('/learn/poses/${pose.slug}'),
                      ),
                    ),
                  );
                }).toList(),
              );
            },
            loading: () => const Center(
              child: Padding(
                padding: EdgeInsets.all(32),
                child: CircularProgressIndicator(),
              ),
            ),
            error: (error, stackTrace) => Card(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  children: [
                    const Text(
                      'Không thể tải thư viện Yoga lúc này. Kiểm tra kết nối API rồi thử lại.',
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 8),
                    FilledButton.tonal(
                      onPressed: () => ref.invalidate(yogaPosesProvider),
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
