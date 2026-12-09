class CommunityPostModel {
  const CommunityPostModel({
    required this.id,
    required this.content,
    required this.visibility,
    required this.authorId,
    required this.authorName,
    required this.likeCount,
    required this.commentCount,
    required this.likedByMe,
    required this.isMine,
    required this.createdAt,
    this.authorAvatarUrl,
    this.imageUrls = const [],
  });

  final String id;
  final String content;
  final String visibility;
  final String authorId;
  final String authorName;
  final String? authorAvatarUrl;
  final List<String> imageUrls;
  final int likeCount;
  final int commentCount;
  final bool likedByMe;
  final bool isMine;
  final DateTime createdAt;

  factory CommunityPostModel.fromJson(Map<String, dynamic> json) {
    final author = json['author'] as Map<String, dynamic>;
    final media = ((json['media'] as List?) ?? const [])
        .cast<Map<String, dynamic>>()
        .map((m) => m['url'] as String?)
        .whereType<String>()
        .toList();

    return CommunityPostModel(
      id: json['id'] as String,
      content: (json['content'] as String?) ?? '',
      visibility: (json['visibility'] as String?) ?? 'PUBLIC',
      authorId: author['id'] as String,
      authorName: (author['displayName'] as String?) ?? 'Người tập Yoga',
      authorAvatarUrl: author['avatarUrl'] as String?,
      imageUrls: media,
      likeCount: (json['likeCount'] as num?)?.toInt() ?? 0,
      commentCount: (json['commentCount'] as num?)?.toInt() ?? 0,
      likedByMe: (json['likedByMe'] as bool?) ?? false,
      isMine: (json['isMine'] as bool?) ?? false,
      createdAt: DateTime.parse(json['createdAt'] as String),
    );
  }
}

class PostCommentModel {
  const PostCommentModel({
    required this.id,
    required this.content,
    required this.authorName,
    required this.createdAt,
  });

  final String id;
  final String content;
  final String authorName;
  final DateTime createdAt;

  factory PostCommentModel.fromJson(Map<String, dynamic> json) {
    final author = json['author'] as Map<String, dynamic>;
    return PostCommentModel(
      id: json['id'] as String,
      content: (json['content'] as String?) ?? '',
      authorName: (author['displayName'] as String?) ?? 'Người tập Yoga',
      createdAt: DateTime.parse(json['createdAt'] as String),
    );
  }
}

class AppNotificationModel {
  const AppNotificationModel({
    required this.id,
    required this.title,
    required this.body,
    required this.isRead,
    required this.createdAt,
  });

  final String id;
  final String title;
  final String body;
  final bool isRead;
  final DateTime createdAt;

  factory AppNotificationModel.fromJson(Map<String, dynamic> json) {
    return AppNotificationModel(
      id: json['id'] as String,
      title: (json['title'] as String?) ?? '',
      body: (json['body'] as String?) ?? '',
      isRead: json['readAt'] != null,
      createdAt: DateTime.parse(json['createdAt'] as String),
    );
  }
}
