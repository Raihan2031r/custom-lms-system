class Group {
  static TABLE_NAME = 'groups';

  constructor(row = {}) {
    this.group_id = row.group_id;
    this.group_name = row.group_name;
    this.course_id = row.course_id;
    this.created_at = row.created_at;
    this.updated_at = row.updated_at;

    if (row.course_name !== undefined) this.course_name = row.course_name;
    if (row.course_code !== undefined) this.course_code = row.course_code;
    if (row.member_count !== undefined) this.member_count = row.member_count;
    if (row.members !== undefined) this.members = row.members;
  }

  static fromRow(row) {
    return row ? new Group(row) : null;
  }

  static fromRows(rows = []) {
    return rows.map((row) => new Group(row));
  }
}

class GroupMember {
  static TABLE_NAME = 'group_members';

  constructor(row = {}) {
    this.group_member_id = row.group_member_id;
    this.group_id = row.group_id;
    this.account_id = row.account_id;
    this.joined_at = row.joined_at;

    if (row.username !== undefined) this.username = row.username;
    if (row.email !== undefined) this.email = row.email;
    if (row.full_name !== undefined) this.full_name = row.full_name;
    if (row.user_identifier !== undefined) this.user_identifier = row.user_identifier;
    if (row.picture_url !== undefined) this.picture_url = row.picture_url;
    if (row.major !== undefined) this.major = row.major;
    if (row.faculty !== undefined) this.faculty = row.faculty;
    if (row.role !== undefined) this.role = row.role;
  }

  static fromRow(row) {
    return row ? new GroupMember(row) : null;
  }

  static fromRows(rows = []) {
    return rows.map((row) => new GroupMember(row));
  }
}

module.exports = {
  Group,
  GroupMember,
};
