import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';

class TeacherCertificateItem {
  const TeacherCertificateItem({
    required this.id,
    required this.certificateName,
    required this.issuingOrganization,
    required this.verificationStatus,
  });

  final String id;
  final String certificateName;
  final String issuingOrganization;
  final String verificationStatus;

  factory TeacherCertificateItem.fromJson(Map<String, dynamic> json) {
    return TeacherCertificateItem(
      id: json['id'] as String,
      certificateName: (json['certificateName'] as String?) ?? '',
      issuingOrganization: (json['issuingOrganization'] as String?) ?? '',
      verificationStatus: (json['verificationStatus'] as String?) ?? 'PENDING',
    );
  }
}

class TeacherPoseProposalItem {
  const TeacherPoseProposalItem({
    required this.id,
    required this.nameVi,
    required this.slug,
    required this.reviewStatus,
  });

  final String id;
  final String nameVi;
  final String slug;
  final String reviewStatus;

  factory TeacherPoseProposalItem.fromJson(Map<String, dynamic> json) {
    return TeacherPoseProposalItem(
      id: json['id'] as String,
      nameVi: (json['nameVi'] as String?) ?? '',
      slug: (json['slug'] as String?) ?? '',
      reviewStatus: (json['reviewStatus'] as String?) ?? 'PENDING',
    );
  }
}

class TeacherWorkspaceData {
  const TeacherWorkspaceData({
    this.introduction,
    this.experienceYears,
    this.teachingLanguages = const ['vi'],
    this.verificationStatus = 'NOT_SUBMITTED',
    this.isVerifiedBadge = false,
    this.certificates = const [],
    this.submittedPoses = const [],
  });

  final String? introduction;
  final int? experienceYears;
  final List<String> teachingLanguages;
  final String verificationStatus;
  final bool isVerifiedBadge;
  final List<TeacherCertificateItem> certificates;
  final List<TeacherPoseProposalItem> submittedPoses;

  factory TeacherWorkspaceData.fromJson(Map<String, dynamic> json) {
    final profile = json['profile'] as Map<String, dynamic>?;
    final certsRaw = (profile?['certificates'] as List?) ?? const [];
    final posesRaw = (json['submittedPoses'] as List?) ?? const [];
    return TeacherWorkspaceData(
      introduction: profile?['introduction'] as String?,
      experienceYears: (profile?['experienceYears'] as num?)?.toInt(),
      teachingLanguages: List<String>.from(
        (profile?['teachingLanguages'] as List?) ?? const ['vi'],
      ),
      verificationStatus:
          (profile?['verificationStatus'] as String?) ?? 'NOT_SUBMITTED',
      isVerifiedBadge: (profile?['isVerifiedBadge'] as bool?) ?? false,
      certificates: certsRaw
          .cast<Map<String, dynamic>>()
          .map(TeacherCertificateItem.fromJson)
          .toList(),
      submittedPoses: posesRaw
          .cast<Map<String, dynamic>>()
          .map(TeacherPoseProposalItem.fromJson)
          .toList(),
    );
  }
}

class OwnedStudioItem {
  const OwnedStudioItem({
    required this.id,
    required this.name,
    required this.status,
    required this.isVerified,
    this.description,
    this.address,
    this.city,
    this.phone,
    this.email,
    this.website,
  });

  final String id;
  final String name;
  final String status;
  final bool isVerified;
  final String? description;
  final String? address;
  final String? city;
  final String? phone;
  final String? email;
  final String? website;

  factory OwnedStudioItem.fromJson(Map<String, dynamic> json) {
    final status = (json['status'] as String?) ?? 'PENDING';
    return OwnedStudioItem(
      id: json['id'] as String,
      name: (json['name'] as String?) ?? '',
      status: status,
      isVerified: (json['isVerified'] as bool?) ?? (status == 'VERIFIED'),
      description: json['description'] as String?,
      address: json['address'] as String?,
      city: json['city'] as String?,
      phone: json['phone'] as String?,
      email: json['email'] as String?,
      website: json['website'] as String?,
    );
  }
}

class WorkspaceRepository {
  WorkspaceRepository(this._dio);

  final Dio _dio;

  Future<TeacherWorkspaceData> fetchMyTeacherWorkspace() async {
    final res = await _dio.get<Map<String, dynamic>>('/teachers/me');
    final data = (res.data?['data'] as Map<String, dynamic>?) ?? const {};
    return TeacherWorkspaceData.fromJson(data);
  }

  Future<void> upsertTeacherProfile({
    required String introduction,
    required int experienceYears,
    required List<String> teachingLanguages,
  }) async {
    await _dio.patch<void>(
      '/teachers/me',
      data: {
        'introduction': introduction,
        'experienceYears': experienceYears,
        'teachingLanguages': teachingLanguages,
      },
    );
  }

  Future<void> submitCertificate({
    required String certificateName,
    required String issuingOrganization,
    required String documentStorageKey,
  }) async {
    await _dio.post<void>(
      '/teachers/me/certificates',
      data: {
        'certificateName': certificateName,
        'issuingOrganization': issuingOrganization,
        'documentStorageKey': documentStorageKey,
      },
    );
  }

  Future<void> submitPoseProposal({
    required String nameVi,
    String? sanskritName,
    required String slug,
    required String description,
    required String instructions,
    String? benefits,
    required String precautions,
    required String difficultyLevel,
  }) async {
    await _dio.post<void>(
      '/teachers/me/pose-submissions',
      data: {
        'nameVi': nameVi,
        if (sanskritName != null && sanskritName.isNotEmpty)
          'sanskritName': sanskritName,
        'slug': slug,
        'description': description,
        'instructions': instructions,
        if (benefits != null && benefits.isNotEmpty) 'benefits': benefits,
        'precautions': precautions,
        'difficultyLevel': difficultyLevel,
      },
    );
  }

  Future<List<OwnedStudioItem>> fetchMyStudios() async {
    final res = await _dio.get<Map<String, dynamic>>('/studios/mine');
    final list = ((res.data?['data'] as List?) ?? const [])
        .cast<Map<String, dynamic>>();
    return list.map(OwnedStudioItem.fromJson).toList();
  }

  Future<void> createStudio({
    required String name,
    String? description,
    String? address,
    String? city,
    String? phone,
    String? email,
    String? website,
  }) async {
    await _dio.post<void>(
      '/studios',
      data: {
        'name': name,
        if (description != null && description.isNotEmpty)
          'description': description,
        if (address != null && address.isNotEmpty) 'address': address,
        if (city != null && city.isNotEmpty) 'city': city,
        if (phone != null && phone.isNotEmpty) 'phone': phone,
        if (email != null && email.isNotEmpty) 'email': email,
        if (website != null && website.isNotEmpty) 'website': website,
        'submitForReview': true,
      },
    );
  }

  Future<void> updateStudio({
    required String studioId,
    required String name,
    String? description,
    String? address,
    String? city,
    String? phone,
    String? email,
    String? website,
  }) async {
    await _dio.patch<void>(
      '/studios/$studioId',
      data: {
        'name': name,
        if (description != null && description.isNotEmpty)
          'description': description,
        if (address != null && address.isNotEmpty) 'address': address,
        if (city != null && city.isNotEmpty) 'city': city,
        if (phone != null && phone.isNotEmpty) 'phone': phone,
        if (email != null && email.isNotEmpty) 'email': email,
        if (website != null && website.isNotEmpty) 'website': website,
      },
    );
  }
}

final workspaceRepositoryProvider = Provider<WorkspaceRepository>((ref) {
  return WorkspaceRepository(ref.watch(apiClientProvider));
});

final myTeacherWorkspaceProvider =
    FutureProvider.autoDispose<TeacherWorkspaceData>((ref) {
  return ref.watch(workspaceRepositoryProvider).fetchMyTeacherWorkspace();
});

final myOwnedStudiosProvider =
    FutureProvider.autoDispose<List<OwnedStudioItem>>((ref) {
  return ref.watch(workspaceRepositoryProvider).fetchMyStudios();
});
