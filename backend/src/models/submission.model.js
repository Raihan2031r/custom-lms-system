class Submission {
  static TABLE_NAME = 'submissions';

  constructor(row = {}) {
    this.submission_id = row.submission_id;
    this.post_id = row.post_id;
    this.account_id = row.account_id;
    this.file_link = row.file_link;
    this.submitted_at = row.submitted_at;

    if (row.post_title !== undefined) this.post_title = row.post_title;
    if (row.section_id !== undefined) this.section_id = row.section_id;
    if (row.course_id !== undefined) this.course_id = row.course_id;
    if (row.course_name !== undefined) this.course_name = row.course_name;
    if (row.course_code !== undefined) this.course_code = row.course_code;
    if (row.student_name !== undefined) this.student_name = row.student_name;
    if (row.student_username !== undefined) this.student_username = row.student_username;
    if (row.student_identifier !== undefined) this.student_identifier = row.student_identifier;
    if (row.grade_id !== undefined) this.grade_id = row.grade_id;
    if (row.grade !== undefined) this.grade = row.grade !== null ? Number(row.grade) : null;
    if (row.grade_comment !== undefined) this.grade_comment = row.grade_comment;
    if (row.graded_at !== undefined) this.graded_at = row.graded_at;
  }

  static fromRow(row) {
    return row ? new Submission(row) : null;
  }

  static fromRows(rows = []) {
    return rows.map((row) => new Submission(row));
  }
}

module.exports = Submission;
