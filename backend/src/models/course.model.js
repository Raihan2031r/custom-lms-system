class Course {
  static TABLE_NAME = 'courses';

  constructor(row = {}) {
    this.course_id = row.course_id;
    this.course_name = row.course_name;
    this.course_code = row.course_code;
    this.description = row.description ?? null;
    this.created_at = row.created_at;
    this.updated_at = row.updated_at;

    if (row.enrollment_count !== undefined) this.enrollment_count = row.enrollment_count;
    if (row.section_count !== undefined) this.section_count = row.section_count;
    if (row.enrollment_id !== undefined) this.enrollment_id = row.enrollment_id;
    if (row.enrolled_at !== undefined) this.enrolled_at = row.enrolled_at;
    if (row.sections !== undefined) this.sections = row.sections;
    if (row.groups !== undefined) this.groups = row.groups;
  }

  static fromRow(row) {
    return row ? new Course(row) : null;
  }

  static fromRows(rows = []) {
    return rows.map((row) => new Course(row));
  }
}

module.exports = Course;
