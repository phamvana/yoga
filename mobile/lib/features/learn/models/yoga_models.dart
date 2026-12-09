class YogaCategoryModel {
  const YogaCategoryModel({
    required this.id,
    required this.slug,
    required this.nameVi,
    this.description,
  });

  final String id;
  final String slug;
  final String nameVi;
  final String? description;

  factory YogaCategoryModel.fromJson(Map<String, dynamic> json) {
    return YogaCategoryModel(
      id: json['id'] as String,
      slug: json['slug'] as String,
      nameVi: json['nameVi'] as String,
      description: json['description'] as String?,
    );
  }
}

class YogaStyleModel {
  const YogaStyleModel({
    required this.id,
    required this.slug,
    required this.nameVi,
    this.description,
  });

  final String id;
  final String slug;
  final String nameVi;
  final String? description;

  factory YogaStyleModel.fromJson(Map<String, dynamic> json) {
    return YogaStyleModel(
      id: json['id'] as String,
      slug: json['slug'] as String,
      nameVi: json['nameVi'] as String,
      description: json['description'] as String?,
    );
  }
}

class YogaPoseMediaModel {
  const YogaPoseMediaModel({
    required this.id,
    required this.mediaType,
    this.url,
    this.externalProvider,
    this.thumbnailUrl,
  });

  final String id;
  final String mediaType;
  final String? url;
  final String? externalProvider;
  final String? thumbnailUrl;

  factory YogaPoseMediaModel.fromJson(Map<String, dynamic> json) {
    return YogaPoseMediaModel(
      id: json['id'] as String,
      mediaType: json['mediaType'] as String,
      url: json['url'] as String?,
      externalProvider: json['externalProvider'] as String?,
      thumbnailUrl: json['thumbnailUrl'] as String?,
    );
  }
}

class YogaPoseSummaryModel {
  const YogaPoseSummaryModel({
    required this.id,
    required this.slug,
    required this.nameVi,
    required this.description,
    required this.difficultyLevel,
    this.sanskritName,
    this.coverUrl,
    this.category,
    this.styles = const [],
  });

  final String id;
  final String slug;
  final String nameVi;
  final String? sanskritName;
  final String description;
  final String difficultyLevel;
  final String? coverUrl;
  final YogaCategoryModel? category;
  final List<YogaStyleModel> styles;

  factory YogaPoseSummaryModel.fromJson(Map<String, dynamic> json) {
    final categoryJson = json['category'] as Map<String, dynamic>?;
    final stylesJson = (json['styles'] as List?) ?? const [];

    return YogaPoseSummaryModel(
      id: json['id'] as String,
      slug: json['slug'] as String,
      nameVi: json['nameVi'] as String,
      sanskritName: json['sanskritName'] as String?,
      description: (json['description'] as String?) ?? '',
      difficultyLevel: (json['difficultyLevel'] as String?) ?? 'BEGINNER',
      coverUrl: json['coverUrl'] as String?,
      category:
          categoryJson != null ? YogaCategoryModel.fromJson(categoryJson) : null,
      styles: stylesJson
          .cast<Map<String, dynamic>>()
          .map(YogaStyleModel.fromJson)
          .toList(),
    );
  }
}

class YogaPoseDetailModel extends YogaPoseSummaryModel {
  const YogaPoseDetailModel({
    required super.id,
    required super.slug,
    required super.nameVi,
    required super.description,
    required super.difficultyLevel,
    required this.instructions,
    required this.precautions,
    super.sanskritName,
    super.coverUrl,
    super.category,
    super.styles,
    this.benefits,
    this.media = const [],
    this.relatedPoses = const [],
  });

  final String instructions;
  final String? benefits;
  final String precautions;
  final List<YogaPoseMediaModel> media;
  final List<YogaPoseSummaryModel> relatedPoses;

  factory YogaPoseDetailModel.fromJson(Map<String, dynamic> json) {
    final base = YogaPoseSummaryModel.fromJson(json);
    final mediaJson = (json['media'] as List?) ?? const [];
    final relatedJson = (json['relatedPoses'] as List?) ?? const [];

    return YogaPoseDetailModel(
      id: base.id,
      slug: base.slug,
      nameVi: base.nameVi,
      sanskritName: base.sanskritName,
      description: base.description,
      difficultyLevel: base.difficultyLevel,
      coverUrl: base.coverUrl,
      category: base.category,
      styles: base.styles,
      instructions: (json['instructions'] as String?) ?? '',
      benefits: json['benefits'] as String?,
      precautions: (json['precautions'] as String?) ?? '',
      media: mediaJson
          .cast<Map<String, dynamic>>()
          .map(YogaPoseMediaModel.fromJson)
          .toList(),
      relatedPoses: relatedJson
          .cast<Map<String, dynamic>>()
          .map(YogaPoseSummaryModel.fromJson)
          .toList(),
    );
  }
}

class PagedPosesResult {
  const PagedPosesResult({
    required this.items,
    required this.hasMore,
    this.nextCursor,
  });

  final List<YogaPoseSummaryModel> items;
  final bool hasMore;
  final String? nextCursor;
}
