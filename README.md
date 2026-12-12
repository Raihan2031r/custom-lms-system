# Ini README

### WIP

## Database

```mermaid
erDiagram
    users {
        UUID account_id PK
        VARCHAR username UK
        VARCHAR email UK
        VARCHAR full_name
        VARCHAR id UK
        TEXT picture_url
        VARCHAR major
        VARCHAR faculty
        user_role role
        VARCHAR password
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    courses {
        UUID course_id PK
        VARCHAR course_name
        VARCHAR course_code UK
        TEXT description
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    enrollments {
        UUID enrollment_id PK
        UUID account_id FK
        UUID course_id FK
        TIMESTAMP enrolled_at
    }

    course_sections {
        UUID section_id PK
        UUID course_id FK
        VARCHAR section_name
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    posts {
        UUID post_id PK
        UUID account_id FK
        UUID section_id FK
        VARCHAR title
        TEXT content
        post_type post_type
        TEXT attachment_link
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    comments {
        UUID comment_id PK
        UUID post_id FK
        UUID account_id FK
        TEXT content
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    submissions {
        UUID submission_id PK
        UUID post_id FK
        UUID account_id FK
        TEXT file_link
        TIMESTAMP submitted_at
    }

    groups {
        UUID group_id PK
        VARCHAR group_name
        UUID course_id FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    group_members {
        UUID group_member_id PK
        UUID group_id FK
        UUID account_id FK
        TIMESTAMP joined_at
    }

    grades {
        UUID grade_id PK
        UUID submission_id FK
        NUMERIC grade
        TEXT comment
        TIMESTAMP graded_at
    }

    users ||--o{ enrollments : "enrolls in"
    courses ||--o{ enrollments : "has"
    courses ||--o{ course_sections : "contains"
    courses ||--o{ groups : "has"
    users ||--o{ posts : "creates"
    course_sections ||--o{ posts : "contains"
    posts ||--o{ comments : "has"
    users ||--o{ comments : "writes"
    posts ||--o{ submissions : "receives"
    users ||--o{ submissions : "submits"
    groups ||--o{ group_members : "includes"
    users ||--o{ group_members : "joins"
    submissions ||--o{ grades : "evaluated by"
```

