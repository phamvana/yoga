import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../auth/models/user_profile_model.dart';
import '../data/learning_repository.dart';
import '../providers/learning_providers.dart';

class ProgramDetailScreen extends ConsumerWidget {
  const ProgramDetailScreen({
    super.key,
    required this.programIdOrSlug,
  });

  final String programIdOrSlug;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final programAsync =
        ref.watch(learningProgramDetailProvider(programIdOrSlug));
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Chi tiết chương trình')),
      body: programAsync.when(
        data: (program) {
          final levelLabel =
              yogaLevelLabels[program.difficultyLevel] ?? program.difficultyLevel;

          return ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Text(
                program.title,
                style: theme.textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  Chip(label: Text(levelLabel)),
                  Chip(label: Text('${program.estimatedDays} ngày')),
                  Chip(label: Text('${program.lessons.length} bài học')),
                ],
              ),
              const SizedBox(height: 12),
              Text(program.description),
              const SizedBox(height: 16),
              FilledButton.icon(
                onPressed: () async {
                  try {
                    await ref
                        .read(learningRepositoryProvider)
                        .enrollProgram(program.id);
                    if (context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text('Đã tham gia chương trình! Chúc bạn tập luyện thật thoải mái.'),
                        ),
                      );
                    }
                  } catch (_) {
                    if (context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text('Vui lòng đăng nhập để tham gia và lưu tiến độ chương trình.'),
                        ),
                      );
                    }
                  }
                },
                icon: const Icon(Icons.play_arrow_rounded),
                label: const Text('Bắt đầu / Tham gia chương trình'),
              ),
              const SizedBox(height: 20),
              Text(
                'Danh sách bài học',
                style: theme.textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 8),
              ...program.lessons.map(
                (lesson) => Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Card(
                    child: ListTile(
                      leading: CircleAvatar(
                        child: Text('${lesson.sequenceNo}'),
                      ),
                      title: Text(lesson.title),
                      subtitle: Text('${lesson.durationMinutes} phút'),
                      trailing: const Icon(Icons.play_circle_outline),
                      onTap: () => context.push('/learn/lessons/${lesson.id}'),
                    ),
                  ),
                ),
              ),
            ],
          );
        },
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, stackTrace) => Center(
          child: FilledButton.tonal(
            onPressed: () =>
                ref.invalidate(learningProgramDetailProvider(programIdOrSlug)),
            child: const Text('Không tải được chương trình — Thử lại'),
          ),
        ),
      ),
    );
  }
}
