import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../../../core/storage/token_storage.dart';
import '../models/user_profile_model.dart';

class AuthRepository {
  AuthRepository(this._dio, this._tokenStorage);

  final Dio _dio;
  final TokenStorage _tokenStorage;

  Future<UserProfileModel> loginWithGoogle({
    required String idToken,
    String? deviceName,
  }) async {
    final res = await _dio.post<Map<String, dynamic>>(
      '/auth/google',
      data: {
        'idToken': idToken,
        if (deviceName != null) 'deviceName': deviceName,
      },
    );
    return _persistTokensAndLoadProfile(res.data);
  }

  Future<UserProfileModel> loginWithFacebook({
    required String accessToken,
    String? deviceName,
  }) async {
    final res = await _dio.post<Map<String, dynamic>>(
      '/auth/facebook',
      data: {
        'accessToken': accessToken,
        if (deviceName != null) 'deviceName': deviceName,
      },
    );
    return _persistTokensAndLoadProfile(res.data);
  }

  Future<UserProfileModel> loginDev({
    String? displayName,
    String role = 'USER',
    String? deviceName,
  }) async {
    final res = await _dio.post<Map<String, dynamic>>(
      '/auth/dev-login',
      data: {
        if (displayName != null) 'displayName': displayName,
        'role': role,
        if (deviceName != null) 'deviceName': deviceName,
      },
    );
    return _persistTokensAndLoadProfile(res.data);
  }

  Future<UserProfileModel> fetchMyProfile() async {
    final res = await _dio.get<Map<String, dynamic>>('/users/me/profile');
    final data = res.data!['data'] as Map<String, dynamic>;
    return UserProfileModel.fromJson(data);
  }

  Future<UserProfileModel> updateMyProfile({
    String? displayName,
    String? bio,
    String? city,
    String? experienceLevel,
    List<String>? goals,
    List<String>? preferredStyles,
    String? profileVisibility,
  }) async {
    final payload = <String, dynamic>{
      if (displayName != null) 'displayName': displayName,
      if (bio != null) 'bio': bio,
      if (city != null) 'city': city,
      if (experienceLevel != null) 'experienceLevel': experienceLevel,
      if (goals != null) 'goals': goals,
      if (preferredStyles != null) 'preferredStyles': preferredStyles,
      if (profileVisibility != null)
        'privacySettings': {'profileVisibility': profileVisibility},
    };
    final res = await _dio.patch<Map<String, dynamic>>(
      '/users/me/profile',
      data: payload,
    );
    final data = res.data!['data'] as Map<String, dynamic>;
    return UserProfileModel.fromJson(data);
  }

  Future<List<ActiveSessionModel>> fetchActiveSessions() async {
    final res = await _dio.get<Map<String, dynamic>>('/auth/sessions');
    final list = (res.data!['data'] as List).cast<Map<String, dynamic>>();
    return list.map(ActiveSessionModel.fromJson).toList();
  }

  Future<void> revokeSession(String sessionId) async {
    await _dio.delete<void>('/auth/sessions/$sessionId');
  }

  Future<void> logout() async {
    final refreshToken = await _tokenStorage.getRefreshToken();
    try {
      await _dio.post<void>(
        '/auth/logout',
        data: {
          if (refreshToken != null) 'refreshToken': refreshToken,
        },
      );
    } finally {
      await _tokenStorage.clearTokens();
    }
  }

  Future<void> logoutAll() async {
    try {
      await _dio.post<void>('/auth/logout-all');
    } finally {
      await _tokenStorage.clearTokens();
    }
  }

  Future<void> requestAccountDeletion({String? reason}) async {
    try {
      await _dio.delete<void>(
        '/users/me',
        data: {if (reason != null && reason.isNotEmpty) 'reason': reason},
      );
    } finally {
      await _tokenStorage.clearTokens();
    }
  }

  Future<UserProfileModel> _persistTokensAndLoadProfile(
    Map<String, dynamic>? body,
  ) async {
    final data = body!['data'] as Map<String, dynamic>;
    await _tokenStorage.saveTokens(
      accessToken: data['accessToken'] as String,
      refreshToken: data['refreshToken'] as String,
    );
    return fetchMyProfile();
  }
}

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return AuthRepository(
    ref.watch(apiClientProvider),
    ref.watch(tokenStorageProvider),
  );
});
