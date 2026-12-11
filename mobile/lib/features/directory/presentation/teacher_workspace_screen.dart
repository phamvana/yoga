import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/workspace_repository.dart';

class TeacherWorkspaceScreen extends ConsumerStatefulWidget {
  const TeacherWorkspaceScreen({super.key});

  @override
  ConsumerState<TeacherWorkspaceScreen> createState() =>
      _TeacherWorkspaceScreenState();
}

class _TeacherWorkspaceScreenState
    extends ConsumerState<TeacherWorkspaceScreen> {
  final _introController = TextEditingController();
  final _yearsController = TextEditingController(text: '5');
  final _langsController = TextEditingController(text: 'vi, en');
  bool _hydrated = false;
  bool _savingProfile = false;

  @override
  void dispose() {
    _introController.dispose();
    _yearsController.dispose();
    _langsController.dispose();
    super.dispose();
  }

  String _statusLabel(String status) {
    switch (status) {
      case 'VERIFIED':
      case 'APPROVED':
        return 'Đã xác minh / duyệt';
      case 'PENDING':
        return 'Chờ Admin duyệt';
      case 'REJECTED':
        return 'Bị từ chối';
      default:
        return 'Chưa gửi chứng chỉ';
    }
  }

  Future<void> _saveProfile() async {
    setState(() => _savingProfile = true);
    try {
      final langs = _langsController.text
          .split(',')
          .map((e) => e.trim())
          .where((e) => e.isNotEmpty)
          .toList();
      await ref.read(workspaceRepositoryProvider).upsertTeacherProfile(
            introduction: _introController.text.trim(),
            experienceYears: int.tryParse(_yearsController.text.trim()) ?? 1,
            teachingLanguages: langs.isEmpty ? ['vi'] : langs,
          );
      ref.invalidate(myTeacherWorkspaceProvider);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Đã cập nhật hồ sơ giáo viên!')),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Không lưu được hồ sơ. Kiểm tra quyền Giáo viên & kết nối.'),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _savingProfile = false);
    }
  }

  Future<void> _openCertificateDialog() async {
    final nameCtrl = TextEditingController(text: 'RYT 200 Yoga Alliance');
    final orgCtrl = TextEditingController(text: 'Yoga Alliance International');
    final keyCtrl = TextEditingController(text: 'certificates/demo-ryt200.jpg');

    final submitted = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Gửi chứng chỉ giảng dạy'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: nameCtrl,
                decoration: const InputDecoration(labelText: 'Tên chứng chỉ *'),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: orgCtrl,
                decoration: const InputDecoration(labelText: 'Tổ chức cấp *'),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: keyCtrl,
                decoration: const InputDecoration(
                  labelText: 'Mã tệp ảnh chứng chỉ (demo) *',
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
            child: const Text('Gửi duyệt'),
          ),
        ],
      ),
    );

    if (submitted == true) {
      try {
        await ref.read(workspaceRepositoryProvider).submitCertificate(
              certificateName: nameCtrl.text.trim(),
              issuingOrganization: orgCtrl.text.trim(),
              documentStorageKey: keyCtrl.text.trim(),
            );
        ref.invalidate(myTeacherWorkspaceProvider);
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Đã gửi chứng chỉ! Mở Web-Admin để duyệt huy hiệu xanh.'),
            ),
          );
        }
      } catch (_) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Không gửi được chứng chỉ.')),
          );
        }
      }
    }

    nameCtrl.dispose();
    orgCtrl.dispose();
    keyCtrl.dispose();
  }

  Future<void> _openPoseProposalDialog() async {
    final nameCtrl = TextEditingController();
    final sanskritCtrl = TextEditingController();
    final slugCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    final instCtrl = TextEditingController();
    final precCtrl = TextEditingController();

    final submitted = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Đề xuất tư thế Yoga mới'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                controller: nameCtrl,
                decoration: const InputDecoration(
                  labelText: 'Tên tiếng Việt *',
                  hintText: 'Tư thế Chim Bồ Câu',
                ),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: sanskritCtrl,
                decoration: const InputDecoration(labelText: 'Tên Sanskrit'),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: slugCtrl,
                decoration: const InputDecoration(
                  labelText: 'Slug (chữ thường, gạch ngang) *',
                  hintText: 'tu-the-chim-bo-cau',
                ),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: descCtrl,
                maxLines: 2,
                decoration: const InputDecoration(labelText: 'Mô tả *'),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: instCtrl,
                maxLines: 3,
                decoration: const InputDecoration(labelText: 'Hướng dẫn từng bước *'),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: precCtrl,
                maxLines: 2,
                decoration: const InputDecoration(
                  labelText: 'Lưu ý an toàn (bắt buộc) *',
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
            child: const Text('Gửi đề xuất'),
          ),
        ],
      ),
    );

    if (submitted == true) {
      try {
        await ref.read(workspaceRepositoryProvider).submitPoseProposal(
              nameVi: nameCtrl.text.trim(),
              sanskritName: sanskritCtrl.text.trim(),
              slug: slugCtrl.text.trim(),
              description: descCtrl.text.trim(),
              instructions: instCtrl.text.trim(),
              precautions: precCtrl.text.trim(),
              difficultyLevel: 'BEGINNER',
            );
        ref.invalidate(myTeacherWorkspaceProvider);
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Đã gửi đề xuất tư thế vào hàng đợi duyệt của Admin!'),
            ),
          );
        }
      } catch (_) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Lỗi gửi đề xuất. Kiểm tra slug (không dấu, không trùng) và các trường bắt buộc.'),
            ),
          );
        }
      }
    }

    nameCtrl.dispose();
    sanskritCtrl.dispose();
    slugCtrl.dispose();
    descCtrl.dispose();
    instCtrl.dispose();
    precCtrl.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final workspaceAsync = ref.watch(myTeacherWorkspaceProvider);
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Cổng Giáo viên Yoga'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: () => ref.invalidate(myTeacherWorkspaceProvider),
          ),
        ],
      ),
      body: workspaceAsync.when(
        data: (data) {
          if (!_hydrated) {
            _hydrated = true;
            _introController.text = data.introduction ?? '';
            _yearsController.text = (data.experienceYears ?? 5).toString();
            _langsController.text = data.teachingLanguages.join(', ');
          }

          return ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Card(
                color: data.isVerifiedBadge
                    ? const Color(0xFFE5F1EC)
                    : const Color(0xFFFFF4ED),
                child: ListTile(
                  leading: Icon(
                    data.isVerifiedBadge
                        ? Icons.verified
                        : Icons.pending_actions_outlined,
                    color: theme.colorScheme.primary,
                  ),
                  title: Text(
                    data.isVerifiedBadge
                        ? 'Hồ sơ đã xác minh (VERIFIED)'
                        : _statusLabel(data.verificationStatus),
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                  subtitle: Text(
                    data.isVerifiedBadge
                        ? 'Huy hiệu giáo viên xác minh đang hiển thị công khai.'
                        : 'Gửi chứng chỉ bên dưới rồi duyệt trên Web-Admin để kích hoạt huy hiệu.',
                  ),
                ),
              ),
              const SizedBox(height: 16),

              Text(
                'Hồ sơ chuyên môn',
                style: theme.textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: _introController,
                maxLines: 3,
                decoration: const InputDecoration(
                  labelText: 'Giới thiệu bản thân & phong cách giảng dạy',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _yearsController,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(
                        labelText: 'Số năm kinh nghiệm',
                        border: OutlineInputBorder(),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: TextField(
                      controller: _langsController,
                      decoration: const InputDecoration(
                        labelText: 'Ngôn ngữ (vi, en)',
                        border: OutlineInputBorder(),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              FilledButton.icon(
                onPressed: _savingProfile ? null : _saveProfile,
                icon: const Icon(Icons.save_outlined),
                label: Text(_savingProfile ? 'Đang lưu...' : 'Lưu hồ sơ giáo viên'),
              ),
              const SizedBox(height: 20),

              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Chứng chỉ giảng dạy (${data.certificates.length})',
                    style: theme.textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  FilledButton.tonalIcon(
                    onPressed: _openCertificateDialog,
                    icon: const Icon(Icons.upload_file_outlined, size: 18),
                    label: const Text('Gửi chứng chỉ'),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              if (data.certificates.isEmpty)
                const Card(
                  child: ListTile(
                    title: Text('Chưa có chứng chỉ nào được gửi.'),
                  ),
                )
              else
                ...data.certificates.map(
                  (c) => Card(
                    child: ListTile(
                      title: Text(c.certificateName),
                      subtitle: Text(c.issuingOrganization),
                      trailing: Chip(label: Text(_statusLabel(c.verificationStatus))),
                    ),
                  ),
                ),

              const SizedBox(height: 20),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Tư thế đã đề xuất (${data.submittedPoses.length})',
                    style: theme.textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  FilledButton.tonalIcon(
                    onPressed: _openPoseProposalDialog,
                    icon: const Icon(Icons.add, size: 18),
                    label: const Text('Đề xuất tư thế'),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              if (data.submittedPoses.isEmpty)
                const Card(
                  child: ListTile(
                    title: Text('Bạn chưa đề xuất tư thế Yoga mới nào.'),
                  ),
                )
              else
                ...data.submittedPoses.map(
                  (p) => Card(
                    child: ListTile(
                      title: Text(p.nameVi),
                      subtitle: Text(p.slug),
                      trailing: Chip(label: Text(_statusLabel(p.reviewStatus))),
                    ),
                  ),
                ),
            ],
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
                  'Không tải được cổng Giáo viên. Hãy đảm bảo bạn đang đăng nhập bằng vai trò Giáo viên.',
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 12),
                FilledButton.tonal(
                  onPressed: () => ref.invalidate(myTeacherWorkspaceProvider),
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
