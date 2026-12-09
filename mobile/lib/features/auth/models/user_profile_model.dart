class UserProfileModel {
  const UserProfileModel({
    required this.id,
    required this.displayName,
    this.email,
    this.username,
    this.avatarUrl,
    this.bio,
    this.city,
    this.countryCode = 'VN',
    this.experienceLevel = 'BEGINNER',
    this.goals = const [],
    this.preferredStyles = const [],
    this.profileVisibility = 'PUBLIC',
    this.practiceLogVisibility = 'PRIVATE',
    this.roles = const ['USER'],
  });

  final String id;
  final String displayName;
  final String? email;
  final String? username;
  final String? avatarUrl;
  final String? bio;
  final String? city;
  final String countryCode;
  final String experienceLevel;
  final List<String> goals;
  final List<String> preferredStyles;
  final String profileVisibility;
  final String practiceLogVisibility;
  final List<String> roles;

  factory UserProfileModel.fromJson(Map<String, dynamic> json) {
    final privacy = json['privacySettings'] as Map<String, dynamic>?;
    return UserProfileModel(
      id: json['id'] as String,
      displayName: (json['displayName'] as String?) ?? 'Người tập Yoga',
      email: json['email'] as String?,
      username: json['username'] as String?,
      avatarUrl: json['avatarUrl'] as String?,
      bio: json['bio'] as String?,
      city: json['city'] as String?,
      countryCode: (json['countryCode'] as String?) ?? 'VN',
      experienceLevel: (json['experienceLevel'] as String?) ?? 'BEGINNER',
      goals: List<String>.from((json['goals'] as List?) ?? const []),
      preferredStyles:
          List<String>.from((json['preferredStyles'] as List?) ?? const []),
      profileVisibility: (privacy?['profileVisibility'] as String?) ?? 'PUBLIC',
      practiceLogVisibility:
          (privacy?['practiceLogVisibility'] as String?) ?? 'PRIVATE',
      roles: List<String>.from((json['roles'] as List?) ?? const ['USER']),
    );
  }
}

class ActiveSessionModel {
  const ActiveSessionModel({
    required this.id,
    required this.isCurrent,
    required this.createdAt,
    required this.expiresAt,
    this.deviceName,
    this.ipAddress,
  });

  final String id;
  final bool isCurrent;
  final DateTime createdAt;
  final DateTime expiresAt;
  final String? deviceName;
  final String? ipAddress;

  factory ActiveSessionModel.fromJson(Map<String, dynamic> json) {
    return ActiveSessionModel(
      id: json['id'] as String,
      isCurrent: (json['isCurrent'] as bool?) ?? false,
      createdAt: DateTime.parse(json['createdAt'] as String),
      expiresAt: DateTime.parse(json['expiresAt'] as String),
      deviceName: json['deviceName'] as String?,
      ipAddress: json['ipAddress'] as String?,
    );
  }
}

const Map<String, String> yogaLevelLabels = {
  'BEGINNER': 'Mới bắt đầu',
  'BASIC': 'Cơ bản',
  'INTERMEDIATE': 'Trung cấp',
  'ADVANCED': 'Nâng cao',
};

const Map<String, String> yogaGoalLabels = {
  'stress_relief': 'Giảm căng thẳng',
  'flexibility': 'Tăng độ dẻo dai',
  'better_sleep': 'Cải thiện giấc ngủ',
  'strength': 'Tăng sức bền & cân bằng',
  'posture': 'Cải thiện tư thế cột sống',
};

const Map<String, String> yogaStyleLabels = {
  'hatha-yoga': 'Hatha Yoga',
  'vinyasa-yoga': 'Vinyasa Yoga',
  'yin-yoga': 'Yin Yoga',
  'restorative-yoga': 'Yoga Phục Hồi',
};
