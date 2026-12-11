import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../features/auth/presentation/onboarding_screen.dart';
import '../../features/community/community_screen.dart';
import '../../features/directory/presentation/directory_screen.dart';
import '../../features/directory/presentation/studio_workspace_screen.dart';
import '../../features/directory/presentation/teacher_workspace_screen.dart';
import '../../features/learn/learn_screen.dart';
import '../../features/learn/pose_detail_screen.dart';
import '../../features/learning/presentation/lesson_player_screen.dart';
import '../../features/learning/presentation/program_detail_screen.dart';
import '../../features/practice_logs/presentation/practice_log_screen.dart';
import '../../features/profile/profile_screen.dart';
import '../../features/shell/main_shell_screen.dart';
import '../../features/today/today_screen.dart';

final _rootNavigatorKey = GlobalKey<NavigatorState>();

final appRouterProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    navigatorKey: _rootNavigatorKey,
    initialLocation: '/today',
    routes: [
      GoRoute(
        path: '/onboarding',
        name: 'onboarding',
        builder: (context, state) => const OnboardingScreen(),
      ),
      GoRoute(
        path: '/practice-logs',
        name: 'practice-logs',
        builder: (context, state) => const PracticeLogScreen(),
      ),
      GoRoute(
        path: '/directory',
        name: 'directory',
        builder: (context, state) => const DirectoryScreen(),
      ),
      GoRoute(
        path: '/teacher-workspace',
        name: 'teacher-workspace',
        builder: (context, state) => const TeacherWorkspaceScreen(),
      ),
      GoRoute(
        path: '/studio-workspace',
        name: 'studio-workspace',
        builder: (context, state) => const StudioWorkspaceScreen(),
      ),
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) {
          return MainShellScreen(navigationShell: navigationShell);
        },
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/today',
                name: 'today',
                builder: (context, state) => const TodayScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/learn',
                name: 'learn',
                builder: (context, state) => const LearnScreen(),
                routes: [
                  GoRoute(
                    path: 'poses/:id',
                    name: 'pose-detail',
                    builder: (context, state) => PoseDetailScreen(
                      poseIdOrSlug: state.pathParameters['id']!,
                    ),
                  ),
                  GoRoute(
                    path: 'programs/:id',
                    name: 'program-detail',
                    builder: (context, state) => ProgramDetailScreen(
                      programIdOrSlug: state.pathParameters['id']!,
                    ),
                  ),
                  GoRoute(
                    path: 'lessons/:id',
                    name: 'lesson-player',
                    builder: (context, state) => LessonPlayerScreen(
                      lessonId: state.pathParameters['id']!,
                    ),
                  ),
                ],
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/community',
                name: 'community',
                builder: (context, state) => const CommunityScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/profile',
                name: 'profile',
                builder: (context, state) => const ProfileScreen(),
              ),
            ],
          ),
        ],
      ),
    ],
  );
});
