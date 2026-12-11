import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/auth_repository.dart';
import '../models/user_profile_model.dart';

class AuthState {
  const AuthState({
    this.profile,
    this.isLoading = false,
    this.errorMessage,
  });

  final UserProfileModel? profile;
  final bool isLoading;
  final String? errorMessage;

  bool get isAuthenticated => profile != null;

  AuthState copyWith({
    UserProfileModel? profile,
    bool clearProfile = false,
    bool? isLoading,
    String? errorMessage,
    bool clearError = false,
  }) {
    return AuthState(
      profile: clearProfile ? null : (profile ?? this.profile),
      isLoading: isLoading ?? this.isLoading,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
    );
  }
}

class AuthNotifier extends Notifier<AuthState> {
  @override
  AuthState build() => const AuthState();

  AuthRepository get _repo => ref.read(authRepositoryProvider);

  Future<bool> loginDevAndSavePreferences({
    required String experienceLevel,
    required List<String> goals,
    required List<String> preferredStyles,
    String role = 'USER',
    String? displayName,
  }) async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      await _repo.loginDev(
        displayName: displayName,
        role: role,
        deviceName: 'Android Real Device',
      );
      final updated = await _repo.updateMyProfile(
        experienceLevel: experienceLevel,
        goals: goals,
        preferredStyles: preferredStyles,
      );
      state = state.copyWith(profile: updated, isLoading: false);
      return true;
    } catch (_) {
      state = state.copyWith(
        isLoading: false,
        errorMessage:
            'Không kết nối được máy chủ. Kiểm tra Backend đang chạy và cùng Wi-Fi/Tailscale.',
      );
      return false;
    }
  }

  Future<void> updatePreferences({
    required String experienceLevel,
    required List<String> goals,
    required List<String> preferredStyles,
    String? displayName,
    String? city,
    String? bio,
  }) async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final updated = await _repo.updateMyProfile(
        displayName: displayName,
        city: city,
        bio: bio,
        experienceLevel: experienceLevel,
        goals: goals,
        preferredStyles: preferredStyles,
      );
      state = state.copyWith(profile: updated, isLoading: false);
    } catch (_) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: 'Không thể cập nhật hồ sơ. Vui lòng thử lại.',
      );
    }
  }

  Future<void> logout() async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      await _repo.logout();
    } finally {
      state = const AuthState();
    }
  }

  Future<void> logoutAll() async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      await _repo.logoutAll();
    } finally {
      state = const AuthState();
    }
  }

  Future<void> deleteAccount({String? reason}) async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      await _repo.requestAccountDeletion(reason: reason);
      state = const AuthState();
    } catch (_) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: 'Không thể gửi yêu cầu xóa tài khoản. Vui lòng thử lại.',
      );
    }
  }
}

final authProvider = NotifierProvider<AuthNotifier, AuthState>(AuthNotifier.new);
