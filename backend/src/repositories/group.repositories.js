const db = require('../config/db');
const { Group, GroupMember } = require('../models');

const findAll = async ({ courseId }) => {
  const params = [];
  let whereClause = '';

  if (courseId) {
    params.push(courseId);
    whereClause = 'WHERE g.course_id = $1';
  }

  const { rows } = await db.query(
    `SELECT g.*, c.course_name, c.course_code,
            (SELECT COUNT(*)::int FROM group_members gm WHERE gm.group_id = g.group_id) AS member_count
     FROM groups g
     JOIN courses c ON c.course_id = g.course_id
     ${whereClause}
     ORDER BY g.created_at ASC`,
    params
  );

  return Group.fromRows(rows);
};

const findByIdWithMembers = async (groupId) => {
  const groupResult = await db.query(
    `SELECT g.*, c.course_name, c.course_code
     FROM groups g
     JOIN courses c ON c.course_id = g.course_id
     WHERE g.group_id = $1`,
    [groupId]
  );

  if (groupResult.rows.length === 0) return null;

  const members = await findMembersByGroupId(groupId);
  return Group.fromRow({
    ...groupResult.rows[0],
    members,
  });
};

const existsById = async (groupId) => {
  const { rows } = await db.query('SELECT group_id FROM groups WHERE group_id = $1', [groupId]);
  return rows.length > 0;
};

const create = async ({ group_name, course_id }) => {
  const { rows } = await db.query(
    `INSERT INTO groups (group_name, course_id)
     VALUES ($1, $2)
     RETURNING *`,
    [group_name, course_id]
  );
  return Group.fromRow(rows[0]);
};

const update = async (groupId, { group_name }) => {
  const { rows } = await db.query(
    `UPDATE groups
     SET group_name = COALESCE($1, group_name),
         updated_at = CURRENT_TIMESTAMP
     WHERE group_id = $2
     RETURNING *`,
    [group_name ?? null, groupId]
  );
  return Group.fromRow(rows[0]);
};

const remove = async (groupId) => {
  const { rows } = await db.query('DELETE FROM groups WHERE group_id = $1 RETURNING *', [groupId]);
  return Group.fromRow(rows[0]);
};

const findMembersByGroupId = async (groupId) => {
  const { rows } = await db.query(
    `SELECT gm.group_member_id, gm.group_id, gm.account_id, gm.joined_at,
            u.username, u.email, u.full_name, u.id AS user_identifier, u.picture_url, u.major, u.faculty, u.role
     FROM group_members gm
     JOIN users u ON u.account_id = gm.account_id
     WHERE gm.group_id = $1
     ORDER BY gm.joined_at ASC`,
    [groupId]
  );
  return GroupMember.fromRows(rows);
};

const addMember = async ({ group_id, account_id }) => {
  const { rows } = await db.query(
    `INSERT INTO group_members (group_id, account_id)
     VALUES ($1, $2)
     RETURNING *`,
    [group_id, account_id]
  );
  return GroupMember.fromRow(rows[0]);
};

const removeMember = async ({ group_id, account_id }) => {
  const { rows } = await db.query(
    'DELETE FROM group_members WHERE group_id = $1 AND account_id = $2 RETURNING *',
    [group_id, account_id]
  );
  return GroupMember.fromRow(rows[0]);
};

module.exports = {
  findAll,
  findByIdWithMembers,
  existsById,
  create,
  update,
  remove,
  findMembersByGroupId,
  addMember,
  removeMember,
};
