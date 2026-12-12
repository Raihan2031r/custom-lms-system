const db = require('../config/db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { isUUID } = require('../utils/validators');

const getGroups = asyncHandler(async (req, res) => {
  const { course_id } = req.query;
  const params = [];
  let whereClause = '';

  if (course_id) {
    if (!isUUID(course_id)) {
      throw new AppError('Format course_id harus berupa UUID yang valid.', 400);
    }
    params.push(course_id);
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

  return sendSuccess(res, {
    message: 'Daftar kelompok berhasil diambil.',
    data: rows,
  });
});

const getGroupById = asyncHandler(async (req, res) => {
  const { groupId } = req.params;

  const groupResult = await db.query(
    `SELECT g.*, c.course_name, c.course_code
     FROM groups g
     JOIN courses c ON c.course_id = g.course_id
     WHERE g.group_id = $1`,
    [groupId]
  );

  if (groupResult.rows.length === 0) {
    throw new AppError('Kelompok tidak ditemukan.', 404);
  }

  const membersResult = await db.query(
    `SELECT gm.group_member_id, gm.account_id, gm.joined_at,
            u.username, u.email, u.full_name, u.id AS user_identifier, u.picture_url, u.major, u.faculty, u.role
     FROM group_members gm
     JOIN users u ON u.account_id = gm.account_id
     WHERE gm.group_id = $1
     ORDER BY gm.joined_at ASC`,
    [groupId]
  );

  return sendSuccess(res, {
    message: 'Detail kelompok berhasil diambil.',
    data: {
      ...groupResult.rows[0],
      members: membersResult.rows,
    },
  });
});

const createGroup = asyncHandler(async (req, res) => {
  const { group_name, course_id } = req.body;

  const courseCheck = await db.query('SELECT course_id FROM courses WHERE course_id = $1', [
    course_id,
  ]);
  if (courseCheck.rows.length === 0) {
    throw new AppError('Course tidak ditemukan.', 404);
  }

  const { rows } = await db.query(
    `INSERT INTO groups (group_name, course_id)
     VALUES ($1, $2)
     RETURNING *`,
    [group_name.trim(), course_id]
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Kelompok baru berhasil dibuat.',
    data: rows[0],
  });
});

const updateGroup = asyncHandler(async (req, res) => {
  const { groupId } = req.params;
  const { group_name } = req.body;

  const { rows } = await db.query(
    `UPDATE groups
     SET group_name = COALESCE($1, group_name),
         updated_at = CURRENT_TIMESTAMP
     WHERE group_id = $2
     RETURNING *`,
    [group_name ? group_name.trim() : null, groupId]
  );

  if (rows.length === 0) {
    throw new AppError('Kelompok tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Kelompok berhasil diperbarui.',
    data: rows[0],
  });
});

const deleteGroup = asyncHandler(async (req, res) => {
  const { groupId } = req.params;

  const { rows } = await db.query('DELETE FROM groups WHERE group_id = $1 RETURNING *', [groupId]);

  if (rows.length === 0) {
    throw new AppError('Kelompok tidak ditemukan.', 404);
  }

  return sendSuccess(res, {
    message: 'Kelompok berhasil dihapus.',
    data: rows[0],
  });
});

const getGroupMembers = asyncHandler(async (req, res) => {
  const { groupId } = req.params;

  const groupCheck = await db.query('SELECT group_id FROM groups WHERE group_id = $1', [groupId]);
  if (groupCheck.rows.length === 0) {
    throw new AppError('Kelompok tidak ditemukan.', 404);
  }

  const { rows } = await db.query(
    `SELECT gm.group_member_id, gm.group_id, gm.account_id, gm.joined_at,
            u.username, u.email, u.full_name, u.id AS user_identifier, u.picture_url, u.major, u.faculty, u.role
     FROM group_members gm
     JOIN users u ON u.account_id = gm.account_id
     WHERE gm.group_id = $1
     ORDER BY gm.joined_at ASC`,
    [groupId]
  );

  return sendSuccess(res, {
    message: 'Daftar anggota kelompok berhasil diambil.',
    data: rows,
  });
});

const addGroupMember = asyncHandler(async (req, res) => {
  const { groupId } = req.params;
  const targetAccountId = req.body.account_id || req.user.account_id;

  if (!isUUID(targetAccountId)) {
    throw new AppError('Field account_id harus berupa UUID yang valid.', 400);
  }

  if (req.user.role === 'student' && targetAccountId !== req.user.account_id) {
    throw new AppError('Mahasiswa hanya dapat menambahkan dirinya sendiri ke kelompok.', 403);
  }

  const groupCheck = await db.query('SELECT group_id FROM groups WHERE group_id = $1', [groupId]);
  if (groupCheck.rows.length === 0) {
    throw new AppError('Kelompok tidak ditemukan.', 404);
  }

  const userCheck = await db.query('SELECT account_id FROM users WHERE account_id = $1', [
    targetAccountId,
  ]);
  if (userCheck.rows.length === 0) {
    throw new AppError('Pengguna tidak ditemukan.', 404);
  }

  const { rows } = await db.query(
    `INSERT INTO group_members (group_id, account_id)
     VALUES ($1, $2)
     RETURNING *`,
    [groupId, targetAccountId]
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Anggota berhasil ditambahkan ke dalam kelompok.',
    data: rows[0],
  });
});

const removeGroupMember = asyncHandler(async (req, res) => {
  const { groupId, accountId } = req.params;

  if (req.user.role === 'student' && accountId !== req.user.account_id) {
    throw new AppError('Mahasiswa hanya dapat mengeluarkan dirinya sendiri dari kelompok.', 403);
  }

  const { rows } = await db.query(
    'DELETE FROM group_members WHERE group_id = $1 AND account_id = $2 RETURNING *',
    [groupId, accountId]
  );

  if (rows.length === 0) {
    throw new AppError('Anggota tidak ditemukan di dalam kelompok ini.', 404);
  }

  return sendSuccess(res, {
    message: 'Anggota berhasil dikeluarkan dari kelompok.',
    data: rows[0],
  });
});

module.exports = {
  getGroups,
  getGroupById,
  createGroup,
  updateGroup,
  deleteGroup,
  getGroupMembers,
  addGroupMember,
  removeGroupMember,
};
