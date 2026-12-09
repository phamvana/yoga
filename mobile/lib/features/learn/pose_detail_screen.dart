import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../auth/models/user_profile_model.dart';
import 'providers/yoga_providers.dart';

class PoseDetailScreen extends ConsumerWidget {
  const PoseDetailScreen({
    super.key,
    required this.poseIdOrSlug,
  });

  final String poseIdOrSlug;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final detailAsync = ref.watch(yogaPoseDetailProvider(poseIdOrSlug));
    final savedIds = ref.watch(savedPoseIdsProvider);
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Chi tiết tư thế')),
      body: detailAsync.when(
        data: (pose) {
          final isSaved = savedIds.contains(pose.id);
          final levelLabel =
              yogaLevelLabels[pose.difficultyLevel] ?? pose.difficultyLevel;

          return ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          pose.nameVi,
                          style: theme.textTheme.headlineSmall?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        if (pose.sanskritName != null)
                          Text(
                            pose.sanskritName!,
                            style: theme.textTheme.titleMedium?.copyWith(
                              fontStyle: FontStyle.italic,
                              color: theme.colorScheme.onSurfaceVariant,
                            ),
                          ),
                      ],
                    ),
                  ),
                  IconButton.filledTonal(
                    tooltip: isSaved ? 'Bỏ lưu' : 'Lưu yêu thích',
                    onPressed: () async {
                      try {
                        await ref
                            .read(savedPoseIdsProvider.notifier)
                            .toggle(pose.id);
                      } catch (_) {
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text('Vui lòng đăng nhập để lưu tư thế yêu thích.'),
                            ),
                          );
                        }
                      }
                    },
                    icon: Icon(
                      isSaved ? Icons.bookmark : Icons.bookmark_border,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  Chip(label: Text(levelLabel)),
                  if (pose.category != null) Chip(label: Text(pose.category!.nameVi)),
                  ...pose.styles.map((s) => Chip(label: Text(s.nameVi))),
                ],
              ),
              const SizedBox(height: 16),
              Text(pose.description),
              const SizedBox(height: 16),

              // Hướng dẫn từng bước
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Hướng dẫn từng bước',
                        style: theme.textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(pose.instructions),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 12),

              // Lợi ích
              if (pose.benefits != null && pose.benefits!.isNotEmpty) ...[
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Lợi ích luyện tập',
                          style: theme.textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(pose.benefits!),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 12),
              ],

              // Lưu ý an toàn (bắt buộc hiển thị nổi bật)
              Card(
                color: const Color(0xFFFFF4ED),
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(
                            Icons.health_and_safety_outlined,
                            color: theme.colorScheme.secondary,
                          ),
                          const SizedBox(width: 8),
                          Text(
                            'Lưu ý an toàn',
                            style: theme.textTheme.titleMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Text(pose.precautions),
                      const SizedBox(height: 8),
                      Text(
                        'Dừng tập ngay nếu thấy đau nhói, chóng mặt hoặc khó thở. Nội dung mang tính tham khảo luyện tập, không thay thế tư vấn y tế.',
                        style: theme.textTheme.bodySmall,
                      ),
                    ],
                  ),
                ),
              ),

              // Tư thế cùng nhóm
              if (pose.relatedPoses.isNotEmpty) ...[
                const SizedBox(height: 20),
                Text(
                  'Tư thế liên quan',
                  style: theme.textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 8),
                ...pose.relatedPoses.map(
                  (related) => Card(
                    child: ListTile(
                      title: Text(related.nameVi),
                      subtitle: related.sanskritName != null
                          ? Text(related.sanskritName!)
                          : null,
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () => context.push('/learn/poses/${related.slug}'),
                    ),
                  ),
                ),
              ],
            ],
          );
        },
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, stackTrace) => Center(
          child: FilledButton.tonal(
            onPressed: () =>
                ref.invalidate(yogaPoseDetailProvider(poseIdOrSlug)),
            child: const Text('Không tải được tư thế — Thử lại'),
          ),
        ),
      ),
    );
  }
}
