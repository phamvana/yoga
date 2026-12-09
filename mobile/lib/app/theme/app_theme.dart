import 'package:flutter/material.dart';

class AppTheme {
  // Bảng màu hài hòa giữa Xanh lá dịu và sắc Pastel bình minh
  static const Color primarySage = Color(0xFF3D8B74);
  static const Color sunrisePeach = Color(0xFFE89B7E);
  static const Color surfaceCream = Color(0xFFFAF8F5);
  static const Color cardSurface = Color(0xFFFFFFFF);
  static const Color inkPrimary = Color(0xFF1F2D2A);
  static const Color inkSecondary = Color(0xFF5A6B66);

  static ThemeData light() {
    final colorScheme = ColorScheme.fromSeed(
      seedColor: primarySage,
      primary: primarySage,
      secondary: sunrisePeach,
      surface: surfaceCream,
      brightness: Brightness.light,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: surfaceCream,
      appBarTheme: const AppBarTheme(
        backgroundColor: surfaceCream,
        foregroundColor: inkPrimary,
        elevation: 0,
        centerTitle: false,
      ),
      cardTheme: CardThemeData(
        color: cardSurface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: const BorderSide(color: Color(0xFFEAE5DD)),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: cardSurface,
        indicatorColor: primarySage.withValues(alpha: 0.14),
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final selected = states.contains(WidgetState.selected);
          return TextStyle(
            fontSize: 12,
            fontWeight: selected ? FontWeight.w600 : FontWeight.w500,
            color: selected ? primarySage : inkSecondary,
          );
        }),
      ),
    );
  }
}
