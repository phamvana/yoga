import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:yoga_community/app/app.dart';
import 'package:yoga_community/features/learning/providers/learning_providers.dart';

void main() {
  testWidgets('Hiển thị đủ 4 tab điều hướng chính bằng tiếng Việt', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          learningProgramsProvider.overrideWith((ref) async => const []),
        ],
        child: const YogaCommunityApp(),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Hôm nay'), findsWidgets);
    expect(find.text('Học Yoga'), findsOneWidget);
    expect(find.text('Cộng đồng'), findsOneWidget);
    expect(find.text('Cá nhân'), findsOneWidget);
  });
}
