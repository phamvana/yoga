# 05. Entity Relationship Diagram (ERD)

## 5.1. ERD -- tài khoản, vai trò và hồ sơ

``` mermaid
erDiagram
    USERS ||--o{ AUTH_PROVIDERS : has
    USERS ||--o{ USER_DEVICES : registers
    USERS ||--o{ USER_SESSIONS : authenticates
    USERS ||--o{ USER_ROLES : assigned
    ROLES ||--o{ USER_ROLES : contains
    USERS ||--o| USER_PROFILES : owns
    USERS ||--o| TEACHER_PROFILES : may_have
    TEACHER_PROFILES ||--o{ TEACHER_CERTIFICATES : submits
    USERS ||--o{ STUDIOS : owns
    STUDIOS ||--o{ STUDIO_TEACHERS : has
    USERS ||--o{ STUDIO_TEACHERS : teaches
```

## 5.2. ERD -- thư viện và học tập

``` mermaid
erDiagram
    YOGA_CATEGORIES ||--o{ YOGA_POSES : categorizes
    YOGA_POSES ||--o{ POSE_MEDIA : contains
    YOGA_POSES ||--o{ POSE_STYLES : classified
    YOGA_STYLES ||--o{ POSE_STYLES : includes
    LEARNING_PROGRAMS ||--o{ PROGRAM_LESSONS : contains
    LESSONS ||--o{ PROGRAM_LESSONS : belongs
    LESSONS ||--o{ LESSON_POSES : includes
    YOGA_POSES ||--o{ LESSON_POSES : used_in
    USERS ||--o{ USER_PROGRAM_ENROLLMENTS : enrolls
    LEARNING_PROGRAMS ||--o{ USER_PROGRAM_ENROLLMENTS : has
    USERS ||--o{ USER_LESSON_PROGRESS : tracks
    LESSONS ||--o{ USER_LESSON_PROGRESS : tracked
    USERS ||--o{ PRACTICE_LOGS : records
```

## 5.3. ERD -- cộng đồng

``` mermaid
erDiagram
    USERS ||--o{ POSTS : creates
    POSTS ||--o{ POST_MEDIA : contains
    POSTS ||--o{ COMMENTS : receives
    USERS ||--o{ COMMENTS : writes
    POSTS ||--o{ POST_LIKES : receives
    USERS ||--o{ POST_LIKES : likes
    USERS ||--o{ USER_FOLLOWS : follows
    USERS ||--o{ BLOCKS : blocks
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ REPORTS : submits
```

## 5.4. Các quan hệ quan trọng

-   Một user có nhiều phương thức đăng nhập.
-   Một user có nhiều role.
-   Một user có tối đa một hồ sơ giáo viên.
-   Một phòng tập có nhiều giáo viên; giáo viên có thể liên kết nhiều
    phòng tập.
-   Một chương trình có nhiều bài học theo thứ tự.
-   Một bài học có thể dùng nhiều tư thế; một tư thế có thể xuất hiện
    trong nhiều bài học.
-   Một user có nhiều bản ghi tiến độ học và nhật ký luyện tập.
-   Một bài viết có nhiều media và bình luận.
-   Quan hệ follow là quan hệ user-user có hướng.

## 5.5. Ghi chú

ERD này mô tả quan hệ logic. Trước khi tạo migration cần rà soát đầy đủ
cardinality, nullability, ON DELETE behavior, unique constraints và
index. Các quan hệ đa hình như report target không thể biểu diễn bằng
một FK thông thường.
