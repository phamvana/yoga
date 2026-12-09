import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../config/app_config.dart';
import '../storage/token_storage.dart';

final apiClientProvider = Provider<Dio>((ref) {
  final tokenStorage = ref.watch(tokenStorageProvider);

  final dio = Dio(
    BaseOptions(
      baseUrl: AppConfig.apiBaseUrl,
      connectTimeout: const Duration(seconds: 15),
      receiveTimeout: const Duration(seconds: 20),
      headers: const {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    ),
  );

  // Separate Dio instance for refresh calls to avoid interceptor deadlocks
  final refreshDio = Dio(
    BaseOptions(
      baseUrl: AppConfig.apiBaseUrl,
      connectTimeout: const Duration(seconds: 15),
      receiveTimeout: const Duration(seconds: 20),
      headers: const {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    ),
  );

  dio.interceptors.add(
    InterceptorsWrapper(
      onRequest: (options, handler) async {
        final accessToken = await tokenStorage.getAccessToken();
        if (accessToken != null && accessToken.isNotEmpty) {
          options.headers['Authorization'] = 'Bearer $accessToken';
        }
        handler.next(options);
      },
      onError: (error, handler) async {
        final isUnauthorized = error.response?.statusCode == 401;
        final isAuthPath = error.requestOptions.path.startsWith('/auth/google') ||
            error.requestOptions.path.startsWith('/auth/facebook') ||
            error.requestOptions.path.startsWith('/auth/refresh');
        final alreadyRetried = error.requestOptions.extra['_retried'] == true;

        if (!isUnauthorized || isAuthPath || alreadyRetried) {
          return handler.next(error);
        }

        final refreshToken = await tokenStorage.getRefreshToken();
        if (refreshToken == null || refreshToken.isEmpty) {
          await tokenStorage.clearTokens();
          return handler.next(error);
        }

        try {
          final refreshRes = await refreshDio.post<Map<String, dynamic>>(
            '/auth/refresh',
            data: {'refreshToken': refreshToken},
          );
          final data = refreshRes.data?['data'] as Map<String, dynamic>?;
          final newAccess = data?['accessToken'] as String?;
          final newRefresh = data?['refreshToken'] as String?;

          if (newAccess == null || newRefresh == null) {
            await tokenStorage.clearTokens();
            return handler.next(error);
          }

          await tokenStorage.saveTokens(
            accessToken: newAccess,
            refreshToken: newRefresh,
          );

          final retryOptions = error.requestOptions;
          retryOptions.headers['Authorization'] = 'Bearer $newAccess';
          retryOptions.extra['_retried'] = true;

          final retriedResponse = await dio.fetch<dynamic>(retryOptions);
          return handler.resolve(retriedResponse);
        } catch (_) {
          await tokenStorage.clearTokens();
          return handler.next(error);
        }
      },
    ),
  );

  return dio;
});
