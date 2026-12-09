import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../learning/data/learning_repository.dart';
import '../../learning/providers/learning_providers.dart';

class PracticeLogScreen extends ConsumerStatefulWidget {
  const PracticeLogScreen({super.key});

  @override
  ConsumerState<PracticeLogScreen> createState() => _PracticeLogScreenState();
}

class _PracticeLogScreenState extends ConsumerState<PracticeLogScreen> {
  final _durationController = TextEditingController(text: '20');
  final _notesController = TextEditingController();
  bool _saving = false;

  @override
  void dispose() {
    _durationController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  Future<void> _submitLog() async {
    final minutes = int.tryParse(_durationController.text.trim()) ?? 0;
    if (minutes <= 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Vui lòng nhập thời lượng luyện tập hợp lệ (> 0 phút).')),
      );
      return;
    }

    setState(() => _saving = true);
    try {
      final todayIso = DateTime.now().toIso8601String().substring(0, 10);
      await ref.read(learningRepositoryProvider).createPracticeLog(
            practiceDate: todayIso,
            durationMinutes: minutes,
            notes: _notesController.text,
          );
      _notesController.clear();
      ref.invalidate(practiceLogsProvider);
      ref.invalidate(practiceSummaryProvider);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Đã lưu nhật ký luyện tập (chế độ Riêng tư).'),
          ),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Vui lòng đăng nhập để lưu nhật ký luyện tập.'),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final logsAsync = ref.watch(practiceLogsProvider);
    final summaryAsync = ref.watch(practiceSummaryProvider);
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Nhật ký luyện tập')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          summaryAsync.when(
            data: (summary) => Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceAround,
                  children: [
                    Column(
                      children: [
                        Text(
                          '${summary.currentWeekSessions}',
                          style: theme.textTheme.headlineSmall?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const Text('Buổi tuần này'),
                      ],
                    ),
                    Column(
                      children: [
                        Text(
                          '${summary.currentWeekMinutes} phút',
                          style: theme.textTheme.headlineSmall?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const Text('Thời lượng tuần'),
                      ],
                    ),
                    Column(
                      children: [
                        Text(
                          '${summary.totalSessions}',
                          style: theme.textTheme.headlineSmall?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const Text('Tổng số buổi'),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            loading: () => const SizedBox.shrink(),
            error: (error, stackTrace) => const SizedBox.shrink(),
          ),
          const SizedBox(height: 12),

          // Form ghi nhật ký mới (mặc định PRIVATE)
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Text(
                        'Ghi nhận buổi tập hôm nay',
                        style: theme.textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const Spacer(),
                      const Chip(
                        avatar: Icon(Icons.lock_outline, size: 16),
                        label: Text('Riêng tư'),
                        visualDensity: VisualDensity.compact,
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: _durationController,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(
                      labelText: 'Thời lượng (phút)',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: _notesController,
                    maxLines: 3,
                    decoration: const InputDecoration(
                      labelText: 'Cảm nhận sau buổi tập (tùy chọn)',
                      border: OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(
                      onPressed: _saving ? null : _submitLog,
                      child: Text(_saving ? 'Đang lưu...' : 'Lưu nhật ký'),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),

          Text(
            'Lịch sử luyện tập',
            style: theme.textTheme.titleMedium?.copyWith(
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 8),
          logsAsync.when(
            data: (logs) {
              if (logs.isEmpty) {
                return const Card(
                  child: Padding(
                    padding: EdgeInsets.all(20),
                    child: Text('Chưa có buổi tập nào được ghi lại.'),
                  ),
                );
              }
              return Column(
                children: logs
                    .map(
                      (log) => Card(
                        child: ListTile(
                          leading: const Icon(Icons.event_available_outlined),
                          title: Text('${log.practiceDate} • ${log.durationMinutes} phút'),
                          subtitle: log.notes != null ? Text(log.notes!) : null,
                          trailing: const Icon(Icons.lock_outline, size: 18),
                        ),
                      ),
                    )
                    .toList(),
              );
            },
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (error, stackTrace) => const Card(
              child: Padding(
                padding: EdgeInsets.all(16),
                child: Text('Đăng nhập để xem và lưu lịch sử luyện tập cá nhân.'),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
