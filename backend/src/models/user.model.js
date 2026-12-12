class User {
  static TABLE_NAME = 'users';
  static ROLES = ['admin', 'teacher', 'student'];
  static PUBLIC_COLUMNS = [
    'account_id',
    'username',
    'email',
    'full_name',
    'id',
    'picture_url',
    'major',
    'faculty',
    'role',
    'created_at',
    'updated_at',
  ];

  constructor(row = {}) {
    this.account_id = row.account_id;
    this.username = row.username;
    this.email = row.email;
    this.full_name = row.full_name;
    this.id = row.id;
    this.picture_url = row.picture_url ?? null;
    this.major = row.major ?? null;
    this.faculty = row.faculty ?? null;
    this.role = row.role ?? 'student';
    this.created_at = row.created_at;
    this.updated_at = row.updated_at;
  }

  static fromRow(row) {
    return row ? new User(row) : null;
  }

  static fromRows(rows = []) {
    return rows.map((row) => new User(row));
  }
}

module.exports = User;
