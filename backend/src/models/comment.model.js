class Comment {
  static TABLE_NAME = 'comments';

  constructor(row = {}) {
    this.comment_id = row.comment_id;
    this.post_id = row.post_id;
    this.account_id = row.account_id;
    this.content = row.content;
    this.created_at = row.created_at;
    this.updated_at = row.updated_at;

    if (row.full_name !== undefined) this.full_name = row.full_name;
    if (row.username !== undefined) this.username = row.username;
    if (row.role !== undefined) this.role = row.role;
    if (row.picture_url !== undefined) this.picture_url = row.picture_url;
  }

  static fromRow(row) {
    return row ? new Comment(row) : null;
  }

  static fromRows(rows = []) {
    return rows.map((row) => new Comment(row));
  }
}

module.exports = Comment;
