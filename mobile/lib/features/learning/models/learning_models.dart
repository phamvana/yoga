class LearningProgramSummary {
  const LearningProgramSummary({
    required this.id,
    required this.slug,
    required this.title,
    required this.summary,
    required this.difficultyLevel,
    required this.goalType,
    required this.estimatedDays,
    required this.lessonCount,
    this.coverUrl,
  });

  final String id;
  final String slug;
  final String title;
  final String summary;
  final String difficultyLevel;
  final String goalType;
  final int estimatedDays;
  final int lessonCount;
  final String? coverUrl;

  factory LearningProgramSummary.fromJson(Map<String, dynamic> json) {
    return LearningProgramSummary(
      id: json['id'] as String,
      slug: json['slug'] as String,
      title: json['title'] as String,
      summary: (json['summary'] as String?) ?? '',
      difficultyLevel: (json['difficultyLevel'] as String?) ?? 'BEGINNER',
      goalType: (json['goalType'] as String?) ?? '',
      estimatedDays: (json['estimatedDays'] as num?)?.toInt() ?? 1,
      lessonCount: (json['lessonCount'] as num?)?.toInt() ?? 0,
      coverUrl: json['coverUrl'] as String?,
    );
  }
}

class ProgramLessonItem {
  const ProgramLessonItem({
    required this.id,
    required this.sequenceNo,
    required this.title,
    required this.durationMinutes,
    required this.difficultyLevel,
    this.summary,
    this.videoProvider,
  });

  final String id;
  final int sequenceNo;
  final String title;
  final String? summary;
  final int durationMinutes;
  final String difficultyLevel;
  final String? videoProvider;

  factory ProgramLessonItem.fromJson(Map<String, dynamic> json) {
    return ProgramLessonItem(
      id: json['id'] as String,
      sequenceNo: (json['sequenceNo'] as num).toInt(),
      title: json['title'] as String,
      summary: json['summary'] as String?,
      durationMinutes: (json['durationMinutes'] as num).toInt(),
      difficultyLevel: (json['difficultyLevel'] as String?) ?? 'BEGINNER',
      videoProvider: json['videoProvider'] as String?,
    );
  }
}

class LearningProgramDetail extends LearningProgramSummary {
  const LearningProgramDetail({
    required super.id,
    required super.slug,
    required super.title,
    required super.summary,
    required super.difficultyLevel,
    required super.goalType,
    required super.estimatedDays,
    required super.lessonCount,
    required this.description,
    required this.lessons,
    super.coverUrl,
  });

  final String description;
  final List<ProgramLessonItem> lessons;

  factory LearningProgramDetail.fromJson(Map<String, dynamic> json) {
    final base = LearningProgramSummary.fromJson(json);
    final lessonsJson = (json['lessons'] as List?) ?? const [];
    return LearningProgramDetail(
      id: base.id,
      slug: base.slug,
      title: base.title,
      summary: base.summary,
      difficultyLevel: base.difficultyLevel,
      goalType: base.goalType,
      estimatedDays: base.estimatedDays,
      lessonCount: base.lessonCount,
      coverUrl: base.coverUrl,
      description: (json['description'] as String?) ?? '',
      lessons: lessonsJson
          .cast<Map<String, dynamic>>()
          .map(ProgramLessonItem.fromJson)
          .toList(),
    );
  }
}

class LessonPoseEntry {
  const LessonPoseEntry({
    required this.sequenceNo,
    required this.poseId,
    required this.poseSlug,
    required this.poseNameVi,
    this.sanskritName,
    this.holdSeconds,
  });

  final int sequenceNo;
  final String poseId;
  final String poseSlug;
  final String poseNameVi;
  final String? sanskritName;
  final int? holdSeconds;

  factory LessonPoseEntry.fromJson(Map<String, dynamic> json) {
    final pose = json['pose'] as Map<String, dynamic>;
    return LessonPoseEntry(
      sequenceNo: (json['sequenceNo'] as num).toInt(),
      holdSeconds: (json['holdSeconds'] as num?)?.toInt(),
      poseId: pose['id'] as String,
      poseSlug: pose['slug'] as String,
      poseNameVi: pose['nameVi'] as String,
      sanskritName: pose['sanskritName'] as String?,
    );
  }
}

class LessonDetailModel {
  const LessonDetailModel({
    required this.id,
    required this.title,
    required this.content,
    required this.durationMinutes,
    required this.difficultyLevel,
    required this.safetyNotice,
    required this.poses,
    this.summary,
    this.videoProvider,
    this.videoUrl,
  });

  final String id;
  final String title;
  final String? summary;
  final String content;
  final String? videoProvider;
  final String? videoUrl;
  final int durationMinutes;
  final String difficultyLevel;
  final String safetyNotice;
  final List<LessonPoseEntry> poses;

  factory LessonDetailModel.fromJson(Map<String, dynamic> json) {
    final posesJson = (json['poses'] as List?) ?? const [];
    return LessonDetailModel(
      id: json['id'] as String,
      title: json['title'] as String,
      summary: json['summary'] as String?,
      content: (json['content'] as String?) ?? '',
      videoProvider: json['videoProvider'] as String?,
      videoUrl: json['videoUrl'] as String?,
      durationMinutes: (json['durationMinutes'] as num).toInt(),
      difficultyLevel: (json['difficultyLevel'] as String?) ?? 'BEGINNER',
      safetyNotice: (json['safetyNotice'] as String?) ?? '',
      poses: posesJson
          .cast<Map<String, dynamic>>()
          .map(LessonPoseEntry.fromJson)
          .toList(),
    );
  }
}

class PracticeLogModel {
  const PracticeLogModel({
    required this.id,
    required this.practiceDate,
    required this.durationMinutes,
    required this.visibility,
    this.notes,
    this.styleName,
  });

  final String id;
  final String practiceDate;
  final int durationMinutes;
  final String visibility;
  final String? notes;
  final String? styleName;

  factory PracticeLogModel.fromJson(Map<String, dynamic> json) {
    final style = json['style'] as Map<String, dynamic>?;
    return PracticeLogModel(
      id: json['id'] as String,
      practiceDate: json['practiceDate'] as String,
      durationMinutes: (json['durationMinutes'] as num).toInt(),
      visibility: (json['visibility'] as String?) ?? 'PRIVATE',
      notes: json['notes'] as String?,
      styleName: style?['nameVi'] as String?,
    );
  }
}

class PracticeLogSummaryModel {
  const PracticeLogSummaryModel({
    required this.totalSessions,
    required this.totalMinutes,
    required this.currentWeekSessions,
    required this.currentWeekMinutes,
  });

  final int totalSessions;
  final int totalMinutes;
  final int currentWeekSessions;
  final int currentWeekMinutes;

  factory PracticeLogSummaryModel.fromJson(Map<String, dynamic> json) {
    return PracticeLogSummaryModel(
      totalSessions: (json['totalSessions'] as num?)?.toInt() ?? 0,
      totalMinutes: (json['totalMinutes'] as num?)?.toInt() ?? 0,
      currentWeekSessions: (json['currentWeekSessions'] as num?)?.toInt() ?? 0,
      currentWeekMinutes: (json['currentWeekMinutes'] as num?)?.toInt() ?? 0,
    );
  }
}
