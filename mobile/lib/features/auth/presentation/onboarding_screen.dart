import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/config/app_config.dart';
import '../../community/providers/community_providers.dart';
import '../../learning/providers/learning_providers.dart';
import '../models/user_profile_model.dart';
import '../providers/auth_provider.dart';

class OnboardingScreen extends ConsumerStatefulWidget {
  const OnboardingScreen({super.key});

  @override
  ConsumerState<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends ConsumerState<OnboardingScreen> {
  bool _acceptedTerms = false;
  String _selectedLevel = 'BEGINNER';
  String _selectedDevRole = 'USER';
  final Set<String> _selectedGoals = {'stress_relief'};
  final Set<String> _selectedStyles = {'hatha-yoga'};

  static const Map<String, String> _devRoleLabels = {
    'USER': 'Học viên',
    'TEACHER': 'Giáo viên',
    'STUDIO_OWNER': 'Chủ phòng tập',
    'ADMIN': 'Quản trị viên',
  };

  void _showOAuthNotice(String providerName) {
    if (!_acceptedTerms) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Vui lòng đồng ý với Điều khoản sử dụng và Chính sách quyền riêng tư trước khi tiếp tục.',
          ),
        ),
      );
      return;
    }

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          'Sẵn sàng kết nối $providerName SDK với API /api/v1/auth/${providerName.toLowerCase()} khi cấu hình Client ID.',
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Bắt đầu hành trình Yoga')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text(
            'Chào mừng bạn đến với Yoga Community',
            style: theme.textTheme.headlineSmall?.copyWith(
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            'Học Yoga bài bản, theo dõi tiến độ mỗi ngày và kết nối cùng cộng đồng yêu Yoga Việt Nam.',
          ),
          const SizedBox(height: 20),

          // Bước 1: Trình độ
          Text(
            '1. Trình độ hiện tại của bạn',
            style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: yogaLevelLabels.entries.map((entry) {
              return ChoiceChip(
                label: Text(entry.value),
                selected: _selectedLevel == entry.key,
                onSelected: (_) => setState(() => _selectedLevel = entry.key),
              );
            }).toList(),
          ),
          const SizedBox(height: 20),

          // Bước 2: Mục tiêu
          Text(
            '2. Mục tiêu luyện tập',
            style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: yogaGoalLabels.entries.map((entry) {
              final selected = _selectedGoals.contains(entry.key);
              return FilterChip(
                label: Text(entry.value),
                selected: selected,
                onSelected: (value) {
                  setState(() {
                    if (value) {
                      _selectedGoals.add(entry.key);
                    } else {
                      _selectedGoals.remove(entry.key);
                    }
                  });
                },
              );
            }).toList(),
          ),
          const SizedBox(height: 20),

          // Bước 3: Phong cách quan tâm
          Text(
            '3. Phong cách Yoga yêu thích',
            style: theme.textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: yogaStyleLabels.entries.map((entry) {
              final selected = _selectedStyles.contains(entry.key);
              return FilterChip(
                label: Text(entry.value),
                selected: selected,
                onSelected: (value) {
                  setState(() {
                    if (value) {
                      _selectedStyles.add(entry.key);
                    } else {
                      _selectedStyles.remove(entry.key);
                    }
                  });
                },
              );
            }).toList(),
          ),
          const SizedBox(height: 24),

          CheckboxListTile(
            contentPadding: EdgeInsets.zero,
            value: _acceptedTerms,
            onChanged: (v) => setState(() => _acceptedTerms = v ?? false),
            title: const Text(
              'Tôi đồng ý với Điều khoản sử dụng và Chính sách quyền riêng tư.',
            ),
            controlAffinity: ListTileControlAffinity.leading,
          ),
          const SizedBox(height: 12),

          if (AppConfig.enableDevLogin) ...[
            Text(
              'Chọn vai trò trải nghiệm (Bản thử nghiệm)',
              style: theme.textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: _devRoleLabels.entries.map((entry) {
                return ChoiceChip(
                  label: Text(entry.value),
                  selected: _selectedDevRole == entry.key,
                  onSelected: (_) => setState(() => _selectedDevRole = entry.key),
                );
              }).toList(),
            ),
            const SizedBox(height: 12),
            FilledButton.icon(
              onPressed: () async {
                if (!_acceptedTerms) {
                  _showOAuthNotice('Dev');
                  return;
                }
                final ok = await ref
                    .read(authProvider.notifier)
                    .loginDevAndSavePreferences(
                      experienceLevel: _selectedLevel,
                      goals: _selectedGoals.toList(),
                      preferredStyles: _selectedStyles.toList(),
                      role: _selectedDevRole,
                    );
                if (!context.mounted) return;
                if (ok) {
                  ref.invalidate(communityFeedProvider);
                  ref.invalidate(notificationsProvider);
                  ref.invalidate(practiceLogsProvider);
                  ref.invalidate(practiceSummaryProvider);
                  final label = _devRoleLabels[_selectedDevRole] ?? _selectedDevRole;
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text('Đã đăng nhập vai trò: $label!'),
                    ),
                  );
                  if (_selectedDevRole == 'TEACHER') {
                    context.go('/profile');
                  } else if (_selectedDevRole == 'STUDIO_OWNER') {
                    context.go('/profile');
                  } else {
                    context.go('/today');
                  }
                } else {
                  final err = ref.read(authProvider).errorMessage ??
                      'Không thể kết nối máy chủ.';
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text(err)),
                  );
                }
              },
              icon: const Icon(Icons.bolt),
              label: Text(
                'Đăng nhập nhanh (${_devRoleLabels[_selectedDevRole] ?? _selectedDevRole})',
              ),
            ),
            const SizedBox(height: 10),
          ],
          OutlinedButton.icon(
            onPressed: () => _showOAuthNotice('Google'),
            icon: const Icon(Icons.login),
            label: const Text('Tiếp tục với Google'),
          ),
          const SizedBox(height: 10),
          OutlinedButton.icon(
            onPressed: () => _showOAuthNotice('Facebook'),
            icon: const Icon(Icons.facebook),
            label: const Text('Tiếp tục với Facebook'),
          ),
          const SizedBox(height: 12),
          TextButton(
            onPressed: () => context.go('/today'),
            child: const Text('Quay lại màn hình chính'),
          ),
        ],
      ),
    );
  }
}
