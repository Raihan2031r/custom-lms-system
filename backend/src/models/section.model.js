class CourseSection {
  static TABLE_NAME = 'course_sections';

  constructor(row = {}) {
    this.section_id = row.section_id;
    this.course_id = row.course_id;
    this.section_name = row.section_name;
    this.created_at = row.created_at;
    this.updated_at = row.updated_at;

    if (row.course_name !== undefined) this.course_name = row.course_name;
    if (row.course_code !== undefined) this.course_code = row.course_code;
    if (row.post_count !== undefined) this.post_count = row.post_count;
    if (row.posts !== undefined) this.posts = row.posts;
  }

  static fromRow(row) {
    return row ? new CourseSection(row) : null;
  }

  static fromRows(rows = []) {
    return rows.map((row) => new CourseSection(row));
  }
}

module.exports = CourseSection;
