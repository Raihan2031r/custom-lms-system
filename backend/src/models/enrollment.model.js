class Enrollment {
  static TABLE_NAME = 'enrollments';

  constructor(row = {}) {
    this.enrollment_id = row.enrollment_id;
    this.account_id = row.account_id;
    this.course_id = row.course_id;
    this.enrolled_at = row.enrolled_at;

    // Optional joined fields
    if (row.username !== undefined) this.username = row.username;
    if (row.email !== undefined) this.email = row.email;
    if (row.full_name !== undefined) this.full_name = row.full_name;
    if (row.user_identifier !== undefined) this.user_identifier = row.user_identifier;
    if (row.picture_url !== undefined) this.picture_url = row.picture_url;
    if (row.major !== undefined) this.major = row.major;
    if (row.faculty !== undefined) this.faculty = row.faculty;
    if (row.role !== undefined) this.role = row.role;
    if (row.course_name !== undefined) this.course_name = row.course_name;
    if (row.course_code !== undefined) this.course_code = row.course_code;
  }

  static fromRow(row) {
    return row ? new Enrollment(row) : null;
  }

  static fromRows(rows = []) {
    return rows.map((row) => new Enrollment(row));
  }
}

module.exports = Enrollment;
