import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/workspace_repository.dart';

class StudioWorkspaceScreen extends ConsumerWidget {
  const StudioWorkspaceScreen({super.key});

  String _statusLabel(String status) {
    switch (status) {
      case 'VERIFIED':
        return 'Đã xác minh công khai';
      case 'PENDING':
        return 'Chờ Admin duyệt';
      case 'REJECTED':
        return 'Từ chối';
      case 'SUSPENDED':
        return 'Tạm ngưng';
      default:
        return status;
    }
  }

  Future<void> _openStudioDialog(
    BuildContext context,
    WidgetRef ref, {
    OwnedStudioItem? existing,
  }) async {
    final nameCtrl = TextEditingController(text: existing?.name ?? '');
    final descCtrl = TextEditingController(text: existing?.description ?? '');
    final cityCtrl =
        TextEditingController(text: existing?.city ?? 'TP. Hồ Chí Minh');
    final addrCtrl = TextEditingController(text: existing?.address ?? '');
    final phoneCtrl = TextEditingController(text: existing?.phone ?? '');
    final emailCtrl = TextEditingController(text: existing?.email ?? '');
    final webCtrl = TextEditingController(text: existing?.website ?? '');

    final submitted = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(
          existing == null ? 'Đăng ký phòng tập mới' : 'Chỉnh sửa phòng tập',
        ),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: nameCtrl,
                decoration: const InputDecoration(labelText: 'Tên phòng tập *'),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: descCtrl,
                maxLines: 2,
                decoration: const InputDecoration(labelText: 'Mô tả không gian & lớp'),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: cityCtrl,
                decoration: const InputDecoration(labelText: 'Thành phố / Khu vực'),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: addrCtrl,
                decoration: const InputDecoration(labelText: 'Địa chỉ cụ thể'),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: phoneCtrl,
                decoration: const InputDecoration(labelText: 'Số điện thoại'),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: emailCtrl,
                decoration: const InputDecoration(labelText: 'Email liên hệ'),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: webCtrl,
                decoration: const InputDecoration(
                  labelText: 'Website (https://...)',
                ),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Hủy'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Lưu'),
          ),
        ],
      ),
    );

    if (submitted == true && nameCtrl.text.trim().isNotEmpty) {
      try {
        final repo = ref.read(workspaceRepositoryProvider);
        if (existing == null) {
          await repo.createStudio(
            name: nameCtrl.text.trim(),
            description: descCtrl.text.trim(),
            city: cityCtrl.text.trim(),
            address: addrCtrl.text.trim(),
            phone: phoneCtrl.text.trim(),
            email: emailCtrl.text.trim(),
            website: webCtrl.text.trim(),
          );
        } else {
          await repo.updateStudio(
            studioId: existing.id,
            name: nameCtrl.text.trim(),
            description: descCtrl.text.trim(),
            city: cityCtrl.text.trim(),
            address: addrCtrl.text.trim(),
            phone: phoneCtrl.text.trim(),
            email: emailCtrl.text.trim(),
            website: webCtrl.text.trim(),
          );
        }
        ref.invalidate(myOwnedStudiosProvider);
        if (context.mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(
                existing == null
                    ? 'Đã đăng ký phòng tập! Mở Web-Admin để duyệt công khai.'
                    : 'Đã cập nhật thông tin phòng tập!',
              ),
            ),
          );
        }
      } catch (_) {
        if (context.mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Không lưu được phòng tập. Kiểm tra định dạng email/website.'),
            ),
          );
        }
      }
    }

    nameCtrl.dispose();
    descCtrl.dispose();
    cityCtrl.dispose();
    addrCtrl.dispose();
    phoneCtrl.dispose();
    emailCtrl.dispose();
    webCtrl.dispose();
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final studiosAsync = ref.watch(myOwnedStudiosProvider);
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Quản lý Phòng tập của tôi'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () => ref.invalidate(myOwnedStudiosProvider),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _openStudioDialog(context, ref),
        icon: const Icon(Icons.add_business_outlined),
        label: const Text('Đăng ký phòng tập'),
      ),
      body: studiosAsync.when(
        data: (studios) {
          if (studios.isEmpty) {
            return const Center(
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Text(
                  'Bạn chưa đăng ký phòng tập nào.\nChạm nút "Đăng ký phòng tập" bên dưới để bắt đầu!',
                  textAlign: TextAlign.center,
                ),
              ),
            );
          }

          return ListView.builder(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 88),
            itemCount: studios.length,
            itemBuilder: (_, index) {
              final s = studios[index];
              return Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: Card(
                  child: ListTile(
                    contentPadding: const EdgeInsets.all(14),
                    leading: CircleAvatar(
                      child: Icon(
                        s.isVerified
                            ? Icons.verified
                            : Icons.storefront_outlined,
                        color: s.isVerified ? theme.colorScheme.primary : null,
                      ),
                    ),
                    title: Text(
                      s.name,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    subtitle: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const SizedBox(height: 4),
                        Chip(
                          label: Text(_statusLabel(s.status)),
                          visualDensity: VisualDensity.compact,
                        ),
                        if (s.address != null || s.city != null)
                          Text(
                            [
                              if (s.address != null) s.address!,
                              if (s.city != null) s.city!,
                            ].join(', '),
                          ),
                        if (s.phone != null) Text('SĐT: ${s.phone}'),
                      ],
                    ),
                    trailing: IconButton(
                      icon: const Icon(Icons.edit_outlined),
                      onPressed: () => _openStudioDialog(
                        context,
                        ref,
                        existing: s,
                      ),
                    ),
                  ),
                ),
              );
            },
          );
        },
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, stackTrace) => Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Text(
                  'Không tải được danh sách phòng tập. Hãy đảm bảo bạn đang đăng nhập bằng vai trò Chủ phòng tập.',
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 12),
                FilledButton.tonal(
                  onPressed: () => ref.invalidate(myOwnedStudiosProvider),
                  child: const Text('Thử lại'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
