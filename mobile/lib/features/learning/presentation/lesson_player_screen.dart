import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';

import '../data/learning_repository.dart';
import '../providers/learning_providers.dart';

class LessonPlayerScreen extends ConsumerWidget {
  const LessonPlayerScreen({
    super.key,
    required this.lessonId,
  });

  final String lessonId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final lessonAsync = ref.watch(lessonDetailProvider(lessonId));
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Bài học Yoga')),
      body: lessonAsync.when(
        data: (lesson) => ListView(
          padding: const EdgeInsets.all(16),
          children: [
            if (lesson.videoUrl != null)
              Card(
                color: theme.colorScheme.primaryContainer.withValues(alpha: 0.45),
                child: InkWell(
                  borderRadius: BorderRadius.circular(16),
                  onTap: () async {
                    final uri = Uri.tryParse(lesson.videoUrl!);
                    if (uri == null) return;
                    final launched = await launchUrl(
                      uri,
                      mode: LaunchMode.externalApplication,
                    );
                    if (!launched && context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text('Không mở được liên kết video trên thiết bị này.'),
                        ),
                      );
                    }
                  },
                  child: Padding(
                    padding: const EdgeInsets.all(20),
                    child: Column(
                      children: [
                        Icon(
                          Icons.play_circle_fill_rounded,
                          size: 56,
                          color: theme.colorScheme.primary,
                        ),
                        const SizedBox(height: 8),
                        Text(
                          'Xem video hướng dẫn (${lesson.videoProvider ?? 'VIDEO'})',
                          style: theme.textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 4),
                        const Text(
                          'Chạm để mở video bài tập trên YouTube',
                          textAlign: TextAlign.center,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            const SizedBox(height: 16),
            Text(
              lesson.title,
              style: theme.textTheme.headlineSmall?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 6),
            Text('Thời lượng gợi ý: ${lesson.durationMinutes} phút'),
            const SizedBox(height: 12),
            Text(lesson.content),
            const SizedBox(height: 16),

            Card(
              color: const Color(0xFFFFF4ED),
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(
                      Icons.health_and_safety_outlined,
                      color: theme.colorScheme.secondary,
                    ),
                    const SizedBox(width: 10),
                    Expanded(child: Text(lesson.safetyNotice)),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),

            if (lesson.poses.isNotEmpty) ...[
              Text(
                'Chuỗi tư thế trong bài',
                style: theme.textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 8),
              ...lesson.poses.map(
                (entry) => Card(
                  child: ListTile(
                    leading: CircleAvatar(child: Text('${entry.sequenceNo}')),
                    title: Text(entry.poseNameVi),
                    subtitle: Text(
                      entry.holdSeconds != null
                          ? 'Giữ khoảng ${entry.holdSeconds} giây'
                          : (entry.sanskritName ?? ''),
                    ),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => context.push('/learn/poses/${entry.poseSlug}'),
                  ),
                ),
              ),
              const SizedBox(height: 16),
            ],

            FilledButton.icon(
              onPressed: () async {
                try {
                  await ref
                      .read(learningRepositoryProvider)
                      .updateLessonProgress(
                        lessonId: lesson.id,
                        status: 'COMPLETED',
                        progressPercent: 100,
                      );
                  if (context.mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content: Text('Đã đánh dấu hoàn thành bài học! Bạn có thể ghi nhật ký buổi tập ngay.'),
                      ),
                    );
                  }
                } catch (_) {
                  if (context.mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content: Text(
                          'Vui lòng đăng nhập và tham gia chương trình trước khi đánh dấu hoàn thành.',
                        ),
                      ),
                    );
                  }
                }
              },
              icon: const Icon(Icons.check_circle_outline),
              label: const Text('Đánh dấu hoàn thành bài học'),
            ),
            const SizedBox(height: 8),
            OutlinedButton.icon(
              onPressed: () => context.push('/practice-logs'),
              icon: const Icon(Icons.edit_calendar_outlined),
              label: const Text('Ghi nhật ký buổi tập này'),
            ),
          ],
        ),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, stackTrace) => Center(
          child: FilledButton.tonal(
            onPressed: () => ref.invalidate(lessonDetailProvider(lessonId)),
            child: const Text('Không tải được bài học — Thử lại'),
          ),
        ),
      ),
    );
  }
}
