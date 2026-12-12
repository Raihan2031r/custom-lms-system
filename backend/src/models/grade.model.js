class Grade {
  static TABLE_NAME = 'grades';

  constructor(row = {}) {
    this.grade_id = row.grade_id;
    this.submission_id = row.submission_id;
    this.grade = row.grade !== undefined && row.grade !== null ? Number(row.grade) : null;
    this.comment = row.comment ?? null;
    this.graded_at = row.graded_at;

    if (row.post_id !== undefined) this.post_id = row.post_id;
    if (row.account_id !== undefined) this.account_id = row.account_id;
    if (row.file_link !== undefined) this.file_link = row.file_link;
    if (row.submitted_at !== undefined) this.submitted_at = row.submitted_at;
    if (row.assignment_title !== undefined) this.assignment_title = row.assignment_title;
    if (row.course_id !== undefined) this.course_id = row.course_id;
    if (row.course_name !== undefined) this.course_name = row.course_name;
    if (row.course_code !== undefined) this.course_code = row.course_code;
    if (row.student_name !== undefined) this.student_name = row.student_name;
    if (row.student_username !== undefined) this.student_username = row.student_username;
    if (row.student_identifier !== undefined) this.student_identifier = row.student_identifier;
  }

  static fromRow(row) {
    return row ? new Grade(row) : null;
  }

  static fromRows(rows = []) {
    return rows.map((row) => new Grade(row));
  }
}

module.exports = Grade;
