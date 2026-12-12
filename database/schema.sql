CREATE DATABASE [DatabaseName];
\c [DatabaseName];

CREATE USER [USER] WITH PASSWORD "[Password]";
GRANT ALL PRIVILEGES ON DATABASE [DatabaseName] TO [USER];

ALTER DEFAULT PRIVILEGES IN SCHEMA public
GRANT ALL PRIVILEGES ON SEQUENCES TO "[USER]";
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO "[USER]";
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO "[USER]";

CREATE TYPE "user_role" AS ENUM ('admin', 'teacher', 'student');

CREATE TABLE IF NOT EXISTS "users" (
    "account_id" UUID PRIMARY KEY DEFAULT uuidv7(),
    "username" VARCHAR(255) NOT NULL UNIQUE,
    "email" VARCHAR(255) NOT NULL UNIQUE,
    "full_name" VARCHAR(255) NOT NULL,
    "id" VARCHAR(255) NOT NULL UNIQUE,
    "picture_url" TEXT,
    "major" VARCHAR(255),
    "faculty" VARCHAR(255),
    "role" "user_role" NOT NULL DEFAULT 'student',
    "password" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "courses" (
    "course_id" UUID PRIMARY KEY DEFAULT uuidv7(),
    "course_name" VARCHAR(255) NOT NULL,
    "course_code" VARCHAR(50) NOT NULL UNIQUE,
    "description" TEXT,
    "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "enrollments" (
    "enrollment_id" UUID PRIMARY KEY DEFAULT uuidv7(),
    "account_id" UUID REFERENCES "users"("account_id") ON DELETE CASCADE,
    "course_id" UUID REFERENCES "courses"("course_id") ON DELETE CASCADE,
    "enrolled_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "course_sections" (
    "section_id" UUID PRIMARY KEY DEFAULT uuidv7(),
    "course_id" UUID REFERENCES "courses"("course_id") ON DELETE CASCADE,
    "section_name" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TYPE "post_type" AS ENUM ('announcement', 'assignment', 'discussion', 'material');
CREATE TABLE IF NOT EXISTS "posts" (
    "post_id" UUID PRIMARY KEY DEFAULT uuidv7(),
    "account_id" UUID REFERENCES "users"("account_id") ON DELETE CASCADE,
    "section_id" UUID REFERENCES "course_sections"("section_id") ON DELETE CASCADE,
    "title" VARCHAR(255) NOT NULL,
    "content" TEXT NOT NULL,
    "post_type" "post_type" NOT NULL,
    "attachment_link" TEXT,
    "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "comments" (
    "comment_id" UUID PRIMARY KEY DEFAULT uuidv7(),
    "post_id" UUID REFERENCES "posts"("post_id") ON DELETE CASCADE,
    "account_id" UUID REFERENCES "users"("account_id") ON DELETE CASCADE,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "submissions" (
    "submission_id" UUID PRIMARY KEY DEFAULT uuidv7(),
    "post_id" UUID REFERENCES "posts"("post_id") ON DELETE CASCADE,
    "account_id" UUID REFERENCES "users"("account_id") ON DELETE CASCADE,
    "file_link" TEXT NOT NULL,
    "submitted_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "groups" (
    "group_id" UUID PRIMARY KEY DEFAULT uuidv7(),
    "group_name" VARCHAR(255) NOT NULL,
    "course_id" UUID REFERENCES "courses"("course_id") ON DELETE CASCADE,
    "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "group_members" (
    "group_member_id" UUID PRIMARY KEY DEFAULT uuidv7(),
    "group_id" UUID REFERENCES "groups"("group_id") ON DELETE CASCADE,
    "account_id" UUID REFERENCES "users"("account_id") ON DELETE CASCADE,
    "joined_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE ("group_id", "account_id")
);

CREATE TABLE IF NOT EXISTS "grades" (
    "grade_id" UUID PRIMARY KEY DEFAULT uuidv7(),
    "submission_id" UUID REFERENCES "submissions"("submission_id") ON DELETE CASCADE,
    "grade" NUMERIC(5, 2) NOT NULL,
    "comment" TEXT,
    "graded_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);