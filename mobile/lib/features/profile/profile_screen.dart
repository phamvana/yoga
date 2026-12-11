import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/config/app_config.dart';
import '../auth/models/user_profile_model.dart';
import '../auth/providers/auth_provider.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  String _roleLabel(String role) {
    switch (role) {
      case 'TEACHER':
        return 'Giáo viên';
      case 'STUDIO_OWNER':
        return 'Chủ phòng tập';
      case 'ADMIN':
        return 'Quản trị viên';
      case 'CONTENT_EDITOR':
        return 'Biên tập viên';
      case 'MODERATOR':
        return 'Kiểm duyệt viên';
      default:
        return 'Học viên';
    }
  }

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
    final roles = profile?.roles ?? const <String>[];
    final isTeacher = roles.contains('TEACHER') || roles.contains('ADMIN');
    final isStudioOwner =
        roles.contains('STUDIO_OWNER') || roles.contains('ADMIN');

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
                    ? 'Trình độ: ${yogaLevelLabels[profile.experienceLevel] ?? profile.experienceLevel}\nVai trò: ${roles.map(_roleLabel).join(', ')}'
                    : 'Đăng nhập để lưu tiến độ học hoặc trải nghiệm Giáo viên / Phòng tập',
              ),
              isThreeLine: profile != null,
              trailing: TextButton(
                onPressed: () => context.push('/onboarding'),
                child: Text(profile != null ? 'Đổi vai trò' : 'Đăng nhập'),
              ),
            ),
          ),
          if (isTeacher) ...[
            const SizedBox(height: 12),
            Card(
              color: const Color(0xFFE5F1EC),
              child: ListTile(
                leading: const Icon(Icons.school_outlined),
                title: const Text(
                  'Cổng Giáo viên Yoga',
                  style: TextStyle(fontWeight: FontWeight.w700),
                ),
                subtitle: const Text(
                  'Hồ sơ giảng dạy, gửi chứng chỉ xác minh & đề xuất tư thế mới',
                ),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => context.push('/teacher-workspace'),
              ),
            ),
          ],
          if (isStudioOwner) ...[
            const SizedBox(height: 12),
            Card(
              color: const Color(0xFFFFF4ED),
              child: ListTile(
                leading: const Icon(Icons.storefront_outlined),
                title: const Text(
                  'Quản lý Phòng tập của tôi',
                  style: TextStyle(fontWeight: FontWeight.w700),
                ),
                subtitle: const Text(
                  'Đăng ký phòng tập mới, cập nhật địa chỉ & theo dõi trạng thái duyệt',
                ),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => context.push('/studio-workspace'),
              ),
            ),
          ],
          if (AppConfig.enableDevLogin && profile == null) ...[
            const SizedBox(height: 12),
            Card(
              child: ListTile(
                leading: const Icon(Icons.switch_account_outlined),
                title: const Text('Trải nghiệm tài khoản Giáo viên / Phòng tập'),
                subtitle: const Text(
                  'Chọn vai trò thử nghiệm ngay trong màn hình Đăng nhập nhanh',
                ),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => context.push('/onboarding'),
              ),
            ),
          ],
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
