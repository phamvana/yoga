import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:youtube_player_iframe/youtube_player_iframe.dart';

import '../../../core/assets/pose_assets.dart';
import '../../../core/audio/voice_guide_service.dart';
import '../data/learning_repository.dart';
import '../providers/learning_providers.dart';

class LessonPlayerScreen extends ConsumerStatefulWidget {
  const LessonPlayerScreen({
    super.key,
    required this.lessonId,
  });

  final String lessonId;

  @override
  ConsumerState<LessonPlayerScreen> createState() => _LessonPlayerScreenState();
}

class _LessonPlayerScreenState extends ConsumerState<LessonPlayerScreen> {
  YoutubePlayerController? _ytController;
  String? _loadedVideoId;
  final VoiceGuideService _voiceGuide = VoiceGuideService();
  bool _isSpeaking = false;

  void _ensureYoutubeController(String? videoUrl) {
    if (videoUrl == null || videoUrl.isEmpty) return;
    final videoId = YoutubePlayerController.convertUrlToId(videoUrl);
    if (videoId == null || videoId.isEmpty || videoId == _loadedVideoId) return;

    _ytController?.close();
    _loadedVideoId = videoId;
    _ytController = YoutubePlayerController.fromVideoId(
      videoId: videoId,
      autoPlay: false,
      params: const YoutubePlayerParams(
        showControls: true,
        showFullscreenButton: true,
        mute: false,
        privacyEnhancedMode: true,
        interfaceLanguage: 'vi',
        origin: 'https://vn.yogacommunity.yoga_community',
      ),
    );
  }

  @override
  void dispose() {
    _ytController?.close();
    _voiceGuide.dispose();
    super.dispose();
  }

  Future<void> _toggleReadLesson(String title, String content) async {
    if (_isSpeaking) {
      await _voiceGuide.stop();
      if (mounted) setState(() => _isSpeaking = false);
      return;
    }
    await _voiceGuide.speakSingle(
      text: '$title. $content',
      onStateChanged: (playing) {
        if (mounted) setState(() => _isSpeaking = playing);
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final lessonAsync = ref.watch(lessonDetailProvider(widget.lessonId));
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Bài học Yoga')),
      body: lessonAsync.when(
        data: (lesson) {
          _ensureYoutubeController(lesson.videoUrl);

          return ListView(
            padding: const EdgeInsets.all(16),
            children: [
              // Trình phát video YouTube trực tiếp ngay trong ứng dụng
              if (_ytController != null) ...[
                ClipRRect(
                  borderRadius: BorderRadius.circular(16),
                  child: YoutubePlayer(
                    controller: _ytController!,
                    aspectRatio: 16 / 9,
                  ),
                ),
                const SizedBox(height: 8),
                if (lesson.videoUrl != null)
                  Align(
                    alignment: Alignment.centerRight,
                    child: TextButton.icon(
                      onPressed: () async {
                        final uri = Uri.tryParse(lesson.videoUrl!);
                        if (uri != null) {
                          await launchUrl(
                            uri,
                            mode: LaunchMode.externalApplication,
                          );
                        }
                      },
                      icon: const Icon(Icons.open_in_new, size: 16),
                      label: const Text('Mở toàn màn hình ngoài ứng dụng'),
                    ),
                  ),
              ],

              const SizedBox(height: 8),
              Text(
                lesson.title,
                style: theme.textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 6),
              Row(
                children: [
                  Expanded(
                    child: Text('Thời lượng gợi ý: ${lesson.durationMinutes} phút'),
                  ),
                  FilledButton.tonalIcon(
                    onPressed: () =>
                        _toggleReadLesson(lesson.title, lesson.content),
                    icon: Icon(
                      _isSpeaking
                          ? Icons.stop_circle_outlined
                          : Icons.volume_up_outlined,
                    ),
                    label: Text(_isSpeaking ? 'Dừng đọc' : 'Nghe hướng dẫn'),
                  ),
                ],
              ),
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
                  'Chuỗi tư thế trong bài (chạm xem ảnh & nghe từng bước)',
                  style: theme.textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 8),
                ...lesson.poses.map(
                  (entry) => Card(
                    child: ListTile(
                      leading: PoseIllustration(
                        slug: entry.poseSlug,
                        width: 52,
                        height: 52,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      title: Text('${entry.sequenceNo}. ${entry.poseNameVi}'),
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
                          content: Text(
                            'Đã đánh dấu hoàn thành bài học! Bạn có thể ghi nhật ký buổi tập ngay.',
                          ),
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
          );
        },
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, stackTrace) => Center(
          child: FilledButton.tonal(
            onPressed: () =>
                ref.invalidate(lessonDetailProvider(widget.lessonId)),
            child: const Text('Không tải được bài học — Thử lại'),
          ),
        ),
      ),
    );
  }
}
