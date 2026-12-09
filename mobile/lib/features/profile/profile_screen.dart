import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../auth/models/user_profile_model.dart';
import '../auth/providers/auth_provider.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  Future<void> _confirmDeleteAccount(BuildContext context, WidgetRef ref) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Xác nhận xóa tài khoản'),
        content: const Text(
          'Hành động này sẽ đăng xuất tất cả thiết bị và gửi yêu cầu xóa dữ liệu cá nhân của bạn. Bạn có chắc chắn muốn tiếp tục?',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Hủy'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: Theme.of(ctx).colorScheme.error,
            ),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Xóa tài khoản'),
          ),
        ],
      ),
    );

    if (confirmed == true) {
      await ref.read(authProvider.notifier).deleteAccount();
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authProvider);
    final profile = authState.profile;

    return Scaffold(
      appBar: AppBar(title: const Text('Cá nhân')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: ListTile(
              leading: const CircleAvatar(
                child: Icon(Icons.person_outline),
              ),
              title: Text(profile?.displayName ?? 'Khách trải nghiệm'),
              subtitle: Text(
                profile != null
                    ? 'Trình độ: ${yogaLevelLabels[profile.experienceLevel] ?? profile.experienceLevel}'
                    : 'Đăng nhập bằng Google hoặc Facebook để lưu tiến độ học',
              ),
              trailing: TextButton(
                onPressed: () => context.push('/onboarding'),
                child: Text(profile != null ? 'Thiết lập' : 'Đăng nhập'),
              ),
            ),
          ),
          const SizedBox(height: 12),
          const Card(
            child: ListTile(
              leading: Icon(Icons.bookmark_outline),
              title: Text('Tư thế & Bài học đã lưu'),
              subtitle: Text('Quản lý danh sách yêu thích của bạn'),
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.devices_outlined),
                  title: const Text('Quản lý phiên đăng nhập'),
                  subtitle: const Text('Xem và đăng xuất khỏi các thiết bị khác'),
                  onTap: () => ref.read(authProvider.notifier).logoutAll(),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: Icon(
                    Icons.delete_forever_outlined,
                    color: Theme.of(context).colorScheme.error,
                  ),
                  title: Text(
                    'Yêu cầu xóa tài khoản',
                    style: TextStyle(color: Theme.of(context).colorScheme.error),
                  ),
                  subtitle: const Text('Thu hồi toàn bộ phiên và ẩn danh dữ liệu cá nhân'),
                  onTap: () => _confirmDeleteAccount(context, ref),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
