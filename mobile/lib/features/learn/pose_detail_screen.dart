import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/assets/pose_assets.dart';
import '../../core/audio/voice_guide_service.dart';
import '../auth/models/user_profile_model.dart';
import 'providers/yoga_providers.dart';

class PoseDetailScreen extends ConsumerStatefulWidget {
  const PoseDetailScreen({
    super.key,
    required this.poseIdOrSlug,
  });

  final String poseIdOrSlug;

  @override
  ConsumerState<PoseDetailScreen> createState() => _PoseDetailScreenState();
}

class _PoseDetailScreenState extends ConsumerState<PoseDetailScreen> {
  final VoiceGuideService _voiceGuide = VoiceGuideService();
  int _activeStepIndex = -1;
  bool _isSpeaking = false;
  double _speechRate = 0.42;

  @override
  void dispose() {
    _voiceGuide.dispose();
    super.dispose();
  }

  Future<void> _togglePlayAll(List<String> steps) async {
    if (_isSpeaking) {
      await _voiceGuide.stop();
      if (mounted) {
        setState(() {
          _isSpeaking = false;
          _activeStepIndex = -1;
        });
      }
      return;
    }

    setState(() {
      _isSpeaking = true;
      _activeStepIndex = 0;
    });

    await _voiceGuide.speakStepsSequentially(
      steps: steps,
      onStepChanged: (idx) {
        if (mounted) {
          setState(() {
            _isSpeaking = true;
            _activeStepIndex = idx;
          });
        }
      },
      onCompleted: () {
        if (mounted) {
          setState(() {
            _isSpeaking = false;
            _activeStepIndex = -1;
          });
        }
      },
    );
  }

  Future<void> _playSingleStep(int index, String text) async {
    if (mounted) {
      setState(() {
        _activeStepIndex = index;
      });
    }
    await _voiceGuide.speakSingle(
      text: 'Bước ${index + 1}. $text',
      onStateChanged: (playing) {
        if (mounted) {
          setState(() {
            _isSpeaking = playing;
            if (!playing) {
              _activeStepIndex = -1;
            }
          });
        }
      },
    );
  }

  Future<void> _changeSpeed(double rate) async {
    setState(() => _speechRate = rate);
    await _voiceGuide.setSpeechRate(rate);
  }

  @override
  Widget build(BuildContext context) {
    final detailAsync = ref.watch(yogaPoseDetailProvider(widget.poseIdOrSlug));
    final savedIds = ref.watch(savedPoseIdsProvider);
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Chi tiết tư thế')),
      body: detailAsync.when(
        data: (pose) {
          final isSaved = savedIds.contains(pose.id);
          final levelLabel =
              yogaLevelLabels[pose.difficultyLevel] ?? pose.difficultyLevel;
          final steps = VoiceGuideService.parseInstructionSteps(pose.instructions);

          return ListView(
            padding: const EdgeInsets.all(16),
            children: [
              // Ảnh minh họa lớn của tư thế
              Card(
                clipBehavior: Clip.antiAlias,
                child: PoseIllustration(
                  slug: pose.slug,
                  networkUrl: pose.coverUrl,
                  width: double.infinity,
                  height: 260,
                  borderRadius: BorderRadius.zero,
                  fit: BoxFit.contain,
                ),
              ),
              const SizedBox(height: 16),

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
                              content: Text(
                                'Vui lòng đăng nhập để lưu tư thế yêu thích.',
                              ),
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

              // Hướng dẫn từng bước kèm âm thanh giọng nói tiếng Việt
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(
                            Icons.record_voice_over_outlined,
                            color: theme.colorScheme.primary,
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'Hướng dẫn từng bước (có âm thanh)',
                              style: theme.textTheme.titleMedium?.copyWith(
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),

                      // Thanh điều khiển âm thanh
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          FilledButton.icon(
                            onPressed: () => _togglePlayAll(steps),
                            icon: Icon(
                              _isSpeaking
                                  ? Icons.stop_circle_outlined
                                  : Icons.volume_up_rounded,
                            ),
                            label: Text(
                              _isSpeaking
                                  ? 'Dừng đọc'
                                  : 'Nghe hướng dẫn từng bước',
                            ),
                          ),
                          ChoiceChip(
                            label: const Text('Chậm'),
                            selected: _speechRate <= 0.36,
                            onSelected: (_) => _changeSpeed(0.35),
                          ),
                          ChoiceChip(
                            label: const Text('Vừa'),
                            selected: _speechRate > 0.36 && _speechRate < 0.50,
                            onSelected: (_) => _changeSpeed(0.42),
                          ),
                          ChoiceChip(
                            label: const Text('Nhanh'),
                            selected: _speechRate >= 0.50,
                            onSelected: (_) => _changeSpeed(0.54),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(
                        'Giọng đọc tiếng Việt tự nghỉ 3 giây giữa mỗi bước để bạn dễ hít thở và vào tư thế.',
                        style: theme.textTheme.bodySmall?.copyWith(
                          color: theme.colorScheme.onSurfaceVariant,
                        ),
                      ),
                      const SizedBox(height: 12),

                      // Danh sách từng bước (highlight bước đang đọc + nút nghe từng bước)
                      ...List.generate(steps.length, (idx) {
                        final isActive = _activeStepIndex == idx;
                        return Container(
                          margin: const EdgeInsets.only(bottom: 8),
                          decoration: BoxDecoration(
                            color: isActive
                                ? theme.colorScheme.primary.withValues(alpha: 0.12)
                                : theme.colorScheme.surfaceContainerLowest,
                            borderRadius: BorderRadius.circular(12),
                            border: isActive
                                ? Border.all(color: theme.colorScheme.primary)
                                : null,
                          ),
                          child: ListTile(
                            dense: true,
                            leading: CircleAvatar(
                              radius: 14,
                              backgroundColor: isActive
                                  ? theme.colorScheme.primary
                                  : theme.colorScheme.primary.withValues(alpha: 0.16),
                              foregroundColor: isActive
                                  ? Colors.white
                                  : theme.colorScheme.primary,
                              child: Text(
                                '${idx + 1}',
                                style: const TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                            title: Text(
                              steps[idx].replaceFirst(RegExp(r'^\d+[\.\)]\s*'), ''),
                            ),
                            trailing: IconButton(
                              tooltip: 'Nghe bước ${idx + 1}',
                              onPressed: () => _playSingleStep(idx, steps[idx]),
                              icon: Icon(
                                isActive
                                    ? Icons.graphic_eq_rounded
                                    : Icons.volume_up_outlined,
                                color: theme.colorScheme.primary,
                              ),
                            ),
                          ),
                        );
                      }),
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
                      leading: PoseIllustration(
                        slug: related.slug,
                        networkUrl: related.coverUrl,
                        width: 48,
                        height: 48,
                        borderRadius: BorderRadius.circular(10),
                      ),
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
                ref.invalidate(yogaPoseDetailProvider(widget.poseIdOrSlug)),
            child: const Text('Không tải được tư thế — Thử lại'),
          ),
        ),
      ),
    );
  }
}
