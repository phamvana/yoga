import 'package:flutter/material.dart';

import '../config/app_config.dart';

String? resolvePoseMediaUrl(String? rawUrl) {
  if (rawUrl == null || rawUrl.trim().isEmpty) return null;
  final trimmed = rawUrl.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    final uri = Uri.tryParse(AppConfig.apiBaseUrl);
    if (uri != null && uri.hasScheme && uri.host.isNotEmpty) {
      final portPart = uri.hasPort ? ':${uri.port}' : '';
      return '${uri.scheme}://${uri.host}$portPart$trimmed';
    }
  }
  return trimmed;
}

const Set<String> _bundledPoseSlugs = {
  'tu-the-trai-nui-tadasana',
  'tu-the-em-be-balasana',
  'tu-the-meo-bo-marjaryasana-bitilasana',
  'tu-the-cho-up-mat-adho-mukha-svanasana',
  'tu-the-ran-ho-mang-bhujangasana',
  'tu-the-chien-binh-1-virabhadrasana-i',
  'tu-the-chien-binh-2-virabhadrasana-ii',
  'tu-the-tam-giac-trikonasana',
  'tu-the-cai-cay-vrikshasana',
  'tu-the-canh-buom-baddha-konasana',
  'tu-the-ngoi-gap-nguoi-paschimottanasana',
  'tu-the-cay-cau-setu-bandhasana',
  'tu-the-xac-chet-savasana',
  'tu-the-con-qua-bakasana',
};

String? bundledPoseAssetPath(String slug) {
  if (_bundledPoseSlugs.contains(slug)) {
    return 'assets/poses/$slug.jpg';
  }
  return null;
}

class PoseIllustration extends StatelessWidget {
  const PoseIllustration({
    super.key,
    required this.slug,
    this.networkUrl,
    this.width,
    this.height,
    this.borderRadius = const BorderRadius.all(Radius.circular(14)),
    this.fit = BoxFit.cover,
  });

  final String slug;
  final String? networkUrl;
  final double? width;
  final double? height;
  final BorderRadius borderRadius;
  final BoxFit fit;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final assetPath = bundledPoseAssetPath(slug);

    Widget fallback() => Container(
          width: width,
          height: height,
          color: theme.colorScheme.primary.withValues(alpha: 0.12),
          alignment: Alignment.center,
          child: Icon(
            Icons.self_improvement,
            size: (height != null && height! > 100) ? 56 : 26,
            color: theme.colorScheme.primary,
          ),
        );

    Widget child;
    final resolvedUrl = resolvePoseMediaUrl(networkUrl);
    if (resolvedUrl != null && resolvedUrl.isNotEmpty) {
      child = Image.network(
        resolvedUrl,
        width: width,
        height: height,
        fit: fit,
        errorBuilder: (context, error, stackTrace) => assetPath != null
            ? Image.asset(
                assetPath,
                width: width,
                height: height,
                fit: fit,
                errorBuilder: (ctx, err, st) => fallback(),
              )
            : fallback(),
      );
    } else if (assetPath != null) {
      child = Image.asset(
        assetPath,
        width: width,
        height: height,
        fit: fit,
        errorBuilder: (context, error, stackTrace) => fallback(),
      );
    } else {
      child = fallback();
    }

    return ClipRRect(
      borderRadius: borderRadius,
      child: child,
    );
  }
}
