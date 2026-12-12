class Post {
  static TABLE_NAME = 'posts';
  static TYPES = ['announcement', 'assignment', 'discussion', 'material'];

  constructor(row = {}) {
    this.post_id = row.post_id;
    this.account_id = row.account_id;
    this.section_id = row.section_id;
    this.title = row.title;
    this.content = row.content;
    this.post_type = row.post_type;
    this.attachment_link = row.attachment_link ?? null;
    this.created_at = row.created_at;
    this.updated_at = row.updated_at;

    if (row.section_name !== undefined) this.section_name = row.section_name;
    if (row.course_id !== undefined) this.course_id = row.course_id;
    if (row.course_name !== undefined) this.course_name = row.course_name;
    if (row.course_code !== undefined) this.course_code = row.course_code;
    if (row.author_name !== undefined) this.author_name = row.author_name;
    if (row.author_username !== undefined) this.author_username = row.author_username;
    if (row.author_role !== undefined) this.author_role = row.author_role;
    if (row.author_picture !== undefined) this.author_picture = row.author_picture;
    if (row.comment_count !== undefined) this.comment_count = row.comment_count;
    if (row.submission_count !== undefined) this.submission_count = row.submission_count;
    if (row.comments !== undefined) this.comments = row.comments;
  }

  static fromRow(row) {
    return row ? new Post(row) : null;
  }

  static fromRows(rows = []) {
    return rows.map((row) => new Post(row));
  }
}

module.exports = Post;
