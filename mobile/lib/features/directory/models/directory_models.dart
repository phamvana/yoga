class TeacherSummaryModel {
  const TeacherSummaryModel({
    required this.id,
    required this.userId,
    required this.displayName,
    required this.isVerifiedBadge,
    required this.teachingLanguages,
    this.avatarUrl,
    this.city,
    this.introduction,
    this.experienceYears,
  });

  final String id;
  final String userId;
  final String displayName;
  final String? avatarUrl;
  final String? city;
  final String? introduction;
  final int? experienceYears;
  final List<String> teachingLanguages;
  final bool isVerifiedBadge;

  factory TeacherSummaryModel.fromJson(Map<String, dynamic> json) {
    return TeacherSummaryModel(
      id: json['id'] as String,
      userId: json['userId'] as String,
      displayName: (json['displayName'] as String?) ?? 'Giáo viên Yoga',
      avatarUrl: json['avatarUrl'] as String?,
      city: json['city'] as String?,
      introduction: json['introduction'] as String?,
      experienceYears: (json['experienceYears'] as num?)?.toInt(),
      teachingLanguages:
          List<String>.from((json['teachingLanguages'] as List?) ?? const ['vi']),
      isVerifiedBadge: (json['isVerifiedBadge'] as bool?) ?? false,
    );
  }
}

class StudioSummaryModel {
  const StudioSummaryModel({
    required this.id,
    required this.name,
    required this.isVerified,
    this.description,
    this.address,
    this.city,
    this.phone,
    this.website,
  });

  final String id;
  final String name;
  final String? description;
  final String? address;
  final String? city;
  final String? phone;
  final String? website;
  final bool isVerified;

  factory StudioSummaryModel.fromJson(Map<String, dynamic> json) {
    return StudioSummaryModel(
      id: json['id'] as String,
      name: (json['name'] as String?) ?? 'Phòng tập Yoga',
      description: json['description'] as String?,
      address: json['address'] as String?,
      city: json['city'] as String?,
      phone: json['phone'] as String?,
      website: json['website'] as String?,
      isVerified: (json['isVerified'] as bool?) ?? false,
    );
  }
}
